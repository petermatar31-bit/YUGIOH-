#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using YugiohRealisticDuel;

public static class YugiohPrototypeSceneBuilder
{
    [MenuItem("YUGIOH/Create Prototype Arena Scene")]
    public static void CreatePrototypeArena()
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var root = new GameObject("YUGIOH Prototype Bootstrap");
        root.AddComponent<YugiohPrototypeBootstrap>();
        const string folder = "Assets/Scenes";
        if (!AssetDatabase.IsValidFolder(folder)) AssetDatabase.CreateFolder("Assets", "Scenes");
        const string path = folder + "/PrototypeArena.unity";
        EditorSceneManager.SaveScene(scene, path);
        AssetDatabase.SaveAssets();
        EditorUtility.DisplayDialog("Prototype scene created", "Open Assets/Scenes/PrototypeArena.unity and press Play.", "OK");
    }
}
#endif
