---
title: Sound feedback with UI sound themes
created: 2027-01-01
refs:
  - git://e920b1f - the commit of this repository the idea was recorded at
---

ahpw could give short sounds as feedback for what the user does and what happens.
The field is called UI sound effects (UI SFX), auditory feedback or sonic microinteractions, and its design discipline is Sonic UI Design or Interface Sound Design.
The feature would be called Sound Feedback, with configurable UI Sound Themes.

The kinds of sound the field names:

| Kind | Use |
| --- | --- |
| Hover | A subtle tick when hovering |
| Click | Feedback when pressing a button |
| Toggle | Switching something on or off |
| Transition | Navigating between views or opening panels |
| Confirmation | The successful completion of an action |
| Error | An invalid or unsuccessful action |
| Notification | Incoming events or messages |
| Selection | Selecting an item or option |
| Dismiss | Closing a modal or removing an item |
| Earcon | A short, recognizable sound tied to one interface event |

A theme would map these kinds to sounds, and the user would pick the theme, or none, in the settings.
Nothing is decided about the sounds' source, their volume, or whether they are off by default.
Softov proposed the name on 2027-01-01 and asked that it be recorded for later work.
