import type { PickerAction, Scena } from '@softov/scena/types';
import { translate } from '@softov/scena';
import { hostBridge } from '../../bridges/data.js';
import { folderLabel } from '../../bridges/words.js';
import { saveFile } from '../../lib/save-file.js';
import { done, failed } from '../../shell/notify/index.js';
import { copyImage, copyText } from '../../ui/control/CopyButton.js';
import { EMOJIcon } from '../emojis.js';
import { downloadFile } from '../folders/actions.js';
import { bytesOf } from '../folders/menu.js';
import { openAsItems, viewersOf } from '../files/viewers.js';
import type { Picture } from './pictures.js';

/** The picture's bytes: read from its host, or the ones its message carries. */
export async function blobOf(host: string, picture: Picture): Promise<Blob> {
  if (picture.data !== undefined) return new Blob([bytesOf(picture.data)], { type: picture.contentType });
  return hostBridge(host).readBlob(picture.uri!, picture.contentType);
}

/** A picture as a PNG: browsers copy no other image type, so another is drawn through a canvas. */
export async function pngOf(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob;
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((png) => (png === null ? reject(new Error('png')) : resolve(png)), 'image/png'));
}

/** Runs a row's work, and says when it fails. */
const attempt = (title: string, work: () => Promise<void>): void => {
  void work().catch((error: unknown) => failed(title, error));
};

/** A sent attachment as its menu needs it: a picture, or any file on the host, or bytes the message carries. */
export interface MenuItem {
  label: string;
  contentType: string;
  uri?: string;
  data?: string;
  /** A picture adds Copy image. */
  picture: boolean;
}

/**
 * A sent attachment's menu, on its thumbnail or chip and in the gallery, as
 * Softov chose on 2026-12-05: Open in a tab, with an "Open as" row for each
 * other viewer the file's kind registers, Download, Copy image for a picture,
 * and Copy path. An attachment the message carries has no file, so it has no
 * Open rows and no Copy path.
 */
export function attachmentMenu(scena: Scena, host: string, item: MenuItem): PickerAction[] {
  const t = (key: string): string => translate(`sessions/pictures/${key}`);
  const row = (key: string, icon: string, work: () => Promise<void>): PickerAction => ({
    title: t(key),
    icon,
    onSelect: (menu) => {
      menu.closeMenu();
      attempt(t(`${key}Failed`), work);
    },
  });
  const uri = item.uri;
  const picture: Picture = { key: '', label: item.label, contentType: item.contentType, ...(uri === undefined ? {} : { uri }), ...(item.data === undefined ? {} : { data: item.data }) };
  return [
    ...(uri === undefined ? [] : [
      row('open', item.picture ? EMOJIcon.image : EMOJIcon.file, async () => {
        await scena.commands.execute('ahp.openFile', { uri, host });
      }),
      ...openAsItems(scena, host, uri, viewersOf(scena, uri)[0]?.component ?? null),
    ]),
    row('download', EMOJIcon.download, async () => {
      if (uri !== undefined) await downloadFile(host, uri);
      else saveFile(item.label, await blobOf(host, picture));
    }),
    ...(item.picture ? [row('copyImage', EMOJIcon.copyText, async () => {
      await copyImage(await pngOf(await blobOf(host, picture)));
      done(t('imageCopied'));
    })] : []),
    ...(uri === undefined ? [] : [row('copyPath', EMOJIcon.link, async () => {
      if (!await copyText(folderLabel(uri))) throw new Error('copy');
      done(t('pathCopied'));
    })]),
  ];
}

/** A picture's menu: the attachment menu with Copy image. */
export const pictureMenu = (scena: Scena, host: string, picture: Picture): PickerAction[] =>
  attachmentMenu(scena, host, { label: picture.label, contentType: picture.contentType, picture: true, ...(picture.uri === undefined ? {} : { uri: picture.uri }), ...(picture.data === undefined ? {} : { data: picture.data }) });
