# YUGIOH REALISTIC DUEL — Unity starter

This folder is a Unity 6 starter project inside the existing repository. Open this folder as the project root in Unity Hub / Unity Editor.

## Included
- Unity project shell (Unity 6.0).
- One-click Editor menu command to create the prototype arena scene.
- Runtime-generated arena floor, player stands, field-zone markers, simple HUD, and an original placeholder monster.
- Three camera views: tactical third-person, first-person inspection, and cinematic.
- Placeholder actor with idle motion and a simple walk/turn demonstration.

## Create the first scene
1. Open the UnityProject folder as a project in Unity Hub.
2. Wait for Unity to import scripts.
3. In Unity Editor, select YUGIOH > Create Prototype Arena Scene.
4. Open Assets/Scenes/PrototypeArena.unity.
5. Press Play. Use the on-screen buttons to change camera mode and move the placeholder monster.

## Important limitations
- This is a visual Unity starter scene, not a complete game.
- The existing JavaScript duel core remains under ../Game/Core/. It is NOT yet connected to this Unity scene. The Unity placeholder HUD does not enforce official Yu-Gi-Oh! rules.
- The placeholder monster is original primitive geometry, not Dark Magician artwork or a production model.
- No licensed card art, anime audio, or extracted game assets are included.
- No Android APK has been built or tested. A Unity Editor installation on a PC or a suitable remote Unity Editor environment is required to generate and build the scene. Unity Cloud project creation alone does not compile this folder.

## Browser integration path
The repository includes a protocol-v1 JavaScript sender, a Unity WebGL SendMessage transport adapter, and a C# receiver. For browser integration, the host page must load the Unity WebGL build, retain the Unity instance returned by `createUnityInstance`, and supply that instance to `createUnityWebGLTransport`. The duel UI and Unity build must run in the same page. See `../docs/UNITY_EVENT_BRIDGE.md` for the wiring example.

## Remaining work
The Unity WebGL build, host HTML/loader integration, Android Chrome runtime test, real monster model/Animator setup, and end-to-end validation have not been completed. Keep all rules decisions in the JavaScript rules core; Unity remains presentation-only.
