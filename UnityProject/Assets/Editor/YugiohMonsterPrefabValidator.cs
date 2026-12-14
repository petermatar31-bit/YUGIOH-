#if UNITY_EDITOR
using System.Collections.Generic;
using System.Text;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

namespace YugiohRealisticDuel.Editor
{
    /// <summary>
    /// Inspects the selected monster prefab/scene actor without changing it.
    /// </summary>
    public static class YugiohMonsterPrefabValidator
    {
        private static readonly string[] RequiredTriggers =
        {
            "Idle", "Walk", "Turn", "Summon", "Attack",
            "Damage", "Victory", "Defeat", "Destruction"
        };

        [MenuItem("YUGIOH/Validate Selected Monster Prefab")]
        public static void ValidateSelected()
        {
            GameObject selected = Selection.activeGameObject;
            if (selected == null)
            {
                Debug.LogError("Monster validation: select a monster prefab or scene actor first.");
                return;
            }

            var report = new StringBuilder();
            var errors = new List<string>();
            var warnings = new List<string>();
            report.AppendLine("Monster validation: " + selected.name);

            UnityMonsterModelBinding binding =
                selected.GetComponentInChildren<UnityMonsterModelBinding>(true);
            Transform visualRoot = binding != null ? binding.VisualRoot : selected.transform;
            Animator animator = binding != null
                ? binding.Animator : selected.GetComponentInChildren<Animator>(true);

            if (binding == null)
                warnings.Add("No UnityMonsterModelBinding found; validating selected hierarchy directly.");

            Renderer[] renderers = visualRoot.GetComponentsInChildren<Renderer>(true);
            if (renderers.Length == 0)
                errors.Add("No Renderer found beneath the visual root.");
            else
            {
                Bounds bounds = renderers[0].bounds;
                foreach (Renderer renderer in renderers)
                    bounds.Encapsulate(renderer.bounds);

                report.AppendLine("Renderer count: " + renderers.Length);
                report.AppendLine("World bounds height: " + bounds.size.y.ToString("F2") + " m");

                if (binding != null && bounds.size.y > 0.001f &&
                    Mathf.Abs(bounds.size.y - binding.TargetHeightMeters) > 0.25f)
                    warnings.Add("Current world height differs from target " +
                        binding.TargetHeightMeters.ToString("F2") +
                        " m. Check prefab scale and runtime fit settings.");
            }

            if (animator == null)
                errors.Add("No Animator found.");
            else if (animator.runtimeAnimatorController == null)
                errors.Add("Animator has no Runtime Animator Controller.");
            else
            {
                report.AppendLine("Animator: " + animator.name);
                report.AppendLine("Controller: " + animator.runtimeAnimatorController.name);

                foreach (string trigger in RequiredTriggers)
                {
                    bool found = false;
                    foreach (AnimatorControllerParameter parameter in animator.parameters)
                    {
                        if (parameter.name == trigger &&
                            parameter.type == AnimatorControllerParameterType.Trigger)
                        {
                            found = true;
                            break;
                        }
                    }

                    if (!found)
                        errors.Add("Missing Animator Trigger parameter: " + trigger);
                }

                AnimatorController controller =
                    animator.runtimeAnimatorController as AnimatorController;
                if (controller == null)
                    warnings.Add("Controller is not a directly inspectable AnimatorController asset.");
                else
                    AppendClipWarnings(controller, warnings);
            }

            foreach (string warning in warnings)
                report.AppendLine("WARNING: " + warning);
            foreach (string error in errors)
                report.AppendLine("ERROR: " + error);

            if (errors.Count == 0)
                report.AppendLine("RESULT: PASS (structural checks only; runtime animation not tested).");
            else
                report.AppendLine("RESULT: FAIL (" + errors.Count + " error(s)).");

            if (errors.Count == 0)
                Debug.Log(report.ToString(), selected);
            else
                Debug.LogError(report.ToString(), selected);
        }

        private static void AppendClipWarnings(AnimatorController controller,
            List<string> warnings)
        {
            foreach (AnimatorControllerLayer layer in controller.layers)
                InspectStateMachine(layer.stateMachine, warnings);
        }

        private static void InspectStateMachine(AnimatorStateMachine machine,
            List<string> warnings)
        {
            foreach (ChildAnimatorState child in machine.states)
            {
                if (child.state.motion == null)
                    warnings.Add("State '" + child.state.name + "' has no Motion clip/blend tree.");
            }

            foreach (ChildAnimatorStateMachine child in machine.stateMachines)
                InspectStateMachine(child.stateMachine, warnings);
        }
    }
}
#endif
