#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

namespace YugiohRealisticDuel.Editor
{
    /// <summary>
    /// Creates a starter Animator Controller with the trigger contract used
    /// by UnityMonsterCommandReceiver. States are intentionally clip-free.
    /// </summary>
    public static class YugiohMonsterAnimatorControllerBuilder
    {
        private const string OutputFolder = "Assets/Animations";
        private const string OutputPath = OutputFolder + "/MonsterPrototype.controller";

        private static readonly string[] TriggerNames =
        {
            "Idle", "Walk", "Turn", "Summon", "Attack",
            "Attack_A", "Attack_B", "Damage", "DamageReaction",
            "Victory", "Defeat", "Destruction"
        };

        [MenuItem("YUGIOH/Create Starter Monster Animator Controller")]
        public static void CreateController()
        {
            if (!AssetDatabase.IsValidFolder(OutputFolder))
                AssetDatabase.CreateFolder("Assets", "Animations");

            AnimatorController controller = AnimatorController.CreateAnimatorControllerAtPath(OutputPath);
            AnimatorStateMachine machine = controller.layers[0].stateMachine;

            foreach (string triggerName in TriggerNames)
            {
                controller.AddParameter(triggerName, AnimatorControllerParameterType.Trigger);
                AnimatorState state = machine.AddState(triggerName);
                if (triggerName == "Idle")
                    machine.defaultState = state;

                AnimatorStateTransition transition = machine.AddAnyStateTransition(state);
                transition.AddCondition(AnimatorConditionMode.If, 0f, triggerName);
                transition.hasExitTime = false;
                transition.duration = 0.08f;
                transition.canTransitionToSelf = false;
            }

            EditorUtility.SetDirty(controller);
            AssetDatabase.SaveAssets();
            Selection.activeObject = controller;
            EditorGUIUtility.PingObject(controller);
            Debug.Log("Created starter monster Animator Controller. Assign real animation clips to its states before runtime testing.");
        }
    }
}
#endif
