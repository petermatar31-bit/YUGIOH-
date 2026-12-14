# Unity C# command receiver

## What this adds
`UnityMonsterCommandReceiver` accepts one protocol-v1 JSON presentation command at a time through its public `ReceiveJson(string json)` method. It validates the envelope, strictly increasing sequence, action allow-list, and registered monster ID before triggering an Animator parameter.

## Scene setup
1. Add an empty GameObject named `Presentation Command Receiver`.
2. Add the `UnityMonsterCommandReceiver` component.
3. Add one Actor Binding per monster presentation ID and assign its Animator.
4. In each Animator Controller, create Trigger parameters for the animations you want to support (for example `Summon`, `Attack`, `Walk`). The command's `animation` value is used only if it exactly matches an existing Trigger parameter; otherwise the receiver uses its fixed action fallback.
5. A future transport can call `ReceiveJson` on Unity's main thread with each complete JSON line.

## Safety and limitations
- This is presentation-only. It cannot make gameplay decisions or modify duel state.
- It does not open sockets, poll files, or execute JavaScript. No transport is wired yet.
- Unknown protocol versions, actions, duplicate/out-of-order sequences, and unregistered actors are rejected.
- Animation/VFX/audio identifiers never cause arbitrary asset loading. VFX/audio fields are reserved for a later allow-listed presentation registry.
- Unity compilation and runtime tests are still required in Unity Editor.
