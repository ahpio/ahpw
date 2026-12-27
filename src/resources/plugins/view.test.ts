import { describe, expect, it } from 'vitest';
import type { PluginView } from '../../bridges/plugins.js';
import { isImageUrl, isResourceImageUri, viewDataPath, viewMethods, viewNode } from './view.js';

/** The Dev Tunnel page, as ahpd's `tunnelView` sends it. */
const TUNNEL: PluginView = {
  root: 'card',
  components: {
    card: { id: 'card', component: 'Card', child: 'body' },
    body: { id: 'body', component: 'Column', children: ['address', 'tunnel-label', 'tunnel', 'relay-up'] },
    address: { id: 'address', component: 'Link', label: 'Open the tunnel', href: 'https://abc-31546.usw2.devtunnels.ms/' },
    'tunnel-label': { id: 'tunnel-label', component: 'Text', text: 'Tunnel' },
    tunnel: { id: 'tunnel', component: 'Text', text: 'quiet-river-1' },
    'relay-up': { id: 'relay-up', component: 'Text', text: 'The relay is up' },
  },
};

describe('viewNode', () => {
  it('draws the Dev Tunnel page as a Card around a Column', () => {
    const node = viewNode(TUNNEL, 's');
    expect(node).toMatchObject({
      component: 'Card',
      child: {
        component: 'Column',
        children: [
          { component: 'Link', label: 'Open the tunnel', href: 'https://abc-31546.usw2.devtunnels.ms/' },
          { component: 'Text', text: 'Tunnel' },
          { component: 'Text', text: 'quiet-river-1' },
          { component: 'Text', text: 'The relay is up' },
        ],
      },
    });
  });

  it('gives a Button its action as the click scena reads, and its child as its label', () => {
    const view: PluginView = {
      root: 'go',
      components: {
        go: { id: 'go', component: 'Button', child: 'word', action: { event: { name: 'x-tunnel/restart', context: { port: 1 } } } },
        word: { id: 'word', component: 'Text', text: 'Restart' },
      },
    };
    expect(viewNode(view, 's')).toMatchObject({
      component: 'Button',
      onClick: { event: { name: 'x-tunnel/restart', context: { port: 1 } } },
      children: [{ component: 'Text', text: 'Restart' }],
    });
  });

  it('leaves out a kind outside the nine, so a view cannot mount a page of ahpw', () => {
    const view: PluginView = {
      root: 'body',
      components: {
        body: { id: 'body', component: 'Column', children: ['page', 'word'] },
        page: { id: 'page', component: 'PluginExplorer' },
        word: { id: 'word', component: 'Text', text: 'Hi' },
      },
    };
    const node = viewNode(view, 's');
    expect(node?.children).toMatchObject([{ component: 'MissingComponent' }, { component: 'Text' }]);
  });

  it('draws nothing for a missing root or a component that names itself', () => {
    expect(viewNode({ root: 'none', components: {} }, 's')).toBeNull();
    expect(viewNode({
      root: 'a',
      components: { a: { id: 'a', component: 'Column', children: ['b'] }, b: { id: 'b', component: 'Card', child: 'a' } },
    }, 's')).toBeNull();
  });
});

describe('viewMethods', () => {
  it('is the methods of the Buttons only', () => {
    const view: PluginView = {
      root: 'go',
      components: {
        go: { id: 'go', component: 'Button', action: { event: { name: 'x-tunnel/restart' } } },
        text: { id: 'text', component: 'Text', text: 'x', action: { event: { name: 'x-other' } } },
      },
    };
    expect([...viewMethods(view)]).toEqual(['x-tunnel/restart']);
    expect(viewMethods(TUNNEL).size).toBe(0);
  });
});

describe('a view with a data model', () => {
  /** A Claude agent's view: one row for each login it names, read from `/logins`. */
  const AGENT: PluginView = {
    root: 'logins',
    components: {
      logins: { id: 'logins', component: 'Column', children: { path: '/logins', componentId: 'login' } },
      login: { id: 'login', component: 'Text', text: { path: 'name' } },
    },
    dataModel: { logins: [{ name: 'work' }, { name: 'home' }] },
  };

  it('keeps a bound prop as a path, and a list as its template over the path, each item\'s path from the item', () => {
    expect(viewNode(AGENT, 's')).toMatchObject({
      component: 'Column',
      children: { path: '/logins', template: { component: 'Text', text: { path: '/name' } } },
    });
  });

  it('draws nothing when a list repeats the component that holds it', () => {
    expect(viewNode({
      root: 'loop',
      components: { loop: { id: 'loop', component: 'Column', children: { path: '/items', componentId: 'loop' } } },
    }, 's')).toBeNull();
  });

  it('keeps its data where scena keeps a surface\'s, the mount key as one step', () => {
    expect(viewDataPath('view:local:connector:work')).toBe('$/surfaces/view:local:connector:work/data');
    expect(viewDataPath('view:wss://a/b:agent:x~y')).toBe('$/surfaces/view:wss:~1~1a~1b:agent:x~0y/data');
  });
});

describe('an Image in a view', () => {
  /** An account view, as a connector's plugin sends it: the picture and the name, read from the data model. */
  const ACCOUNT: PluginView = {
    root: 'row',
    components: {
      row: { id: 'row', component: 'Row', children: ['picture', 'name'] },
      picture: { id: 'picture', component: 'Image', url: { path: '/picture' }, variant: 'avatar', label: { path: '/name' }, style: { position: 'fixed' }, src: 'https://other.example/x.png' },
      name: { id: 'name', component: 'Text', text: { path: '/name' } },
    },
    dataModel: { picture: 'https://cdn.example/me.jpg', name: 'me' },
  };

  it('is drawn by ViewImage with only its url, its variant and its label', () => {
    const node = viewNode(ACCOUNT, 's');
    expect(node).toMatchObject({
      component: 'Row',
      children: [{ component: 'ViewImage', url: { path: '/picture' }, variant: 'avatar', label: { path: '/name' } }, { component: 'Text' }],
    });
    const picture = (node as { children: Record<string, unknown>[] }).children[0];
    expect(picture).not.toHaveProperty('style');
    expect(picture).not.toHaveProperty('src');
  });

  it('takes an absolute http(s) URL or a raster data: URL, as ahpd does', () => {
    expect(isImageUrl('https://cdn.example/me.jpg')).toBe(true);
    expect(isImageUrl('http://cdn.example/me.jpg')).toBe(true);
    expect(isImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isImageUrl('javascript:alert(1)')).toBe(false);
    expect(isImageUrl('/me.jpg')).toBe(false);
    expect(isImageUrl('https://')).toBe(false);
    expect(isImageUrl(undefined)).toBe(false);
  });

  it('takes a resource URI the host reads, but not a file, script or blob one', () => {
    expect(isImageUrl('instagram-picture://work%3Aacct/3f2a.jpg')).toBe(true);
    expect(isImageUrl('whatsapp-picture://phone/9c1d.png')).toBe(true);
    expect(isImageUrl('x-ahpd.files+v2://a')).toBe(true);
    expect(isResourceImageUri('instagram-picture://work%3Aacct/3f2a.jpg')).toBe(true);
    expect(isResourceImageUri('https://cdn.example/me.jpg')).toBe(false);
    expect(isResourceImageUri('data:image/png;base64,iVBORw0KGgo=')).toBe(false);
    for (const refused of ['file:///etc/passwd', 'FILE:///etc/passwd', 'javascript://%0Aalert(1)', 'JavaScript://x', 'vbscript://x', 'blob://x', 'data://x', 'instagram-picture://', 'instagram-picture:x', '1x://a', '-x://a', 'a b://c']) {
      expect(isImageUrl(refused), refused).toBe(false);
    }
  });

  it('names the host the view came from on each Image, so it can read a resource URI', () => {
    const node = viewNode(ACCOUNT, 's', 'local');
    expect((node as { children: Record<string, unknown>[] }).children[0]).toMatchObject({ component: 'ViewImage', host: 'local' });
    expect((viewNode(ACCOUNT, 's') as { children: Record<string, unknown>[] }).children[0]).not.toHaveProperty('host');
  });
});
