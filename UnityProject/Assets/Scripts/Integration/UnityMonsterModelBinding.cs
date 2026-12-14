using UnityEngine;

namespace YugiohRealisticDuel
{
    /// <summary>
    /// Inspector-driven binding for replacing prototype geometry with an
    /// original or properly licensed monster prefab. This component does not
    /// load files or assets from command messages.
    /// </summary>
    public sealed class UnityMonsterModelBinding : MonoBehaviour
    {
        [Header("Model")]
        [SerializeField] private Transform visualRoot;
        [SerializeField] private Animator animator;
        [SerializeField] private bool fitToTargetHeight = true;
        [SerializeField, Min(0.1f)] private float targetHeightMeters = 4f;

        [Header("Rig validation")]
        [SerializeField] private bool requireAnimatorForProduction = true;
        [SerializeField] private bool logValidation = true;

        public Transform VisualRoot => visualRoot != null ? visualRoot : transform;
        public Animator Animator => animator;
        public float TargetHeightMeters => targetHeightMeters;

        private void Awake()
        {
            if (visualRoot == null) visualRoot = transform;
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (fitToTargetHeight) FitVisualToTargetHeight();
            ValidateBinding();
        }

        /// <summary>
        /// Uniformly scales the assigned visual hierarchy to the configured
        /// world-space height. Keep the actor root separate from visualRoot
        /// when gameplay positioning must not be affected by mesh offsets.
        /// </summary>
        public bool FitVisualToTargetHeight()
        {
            if (visualRoot == null) return false;

            Renderer[] renderers = visualRoot.GetComponentsInChildren<Renderer>(true);
            if (renderers.Length == 0) return false;

            Bounds bounds = renderers[0].bounds;
            for (int i = 1; i < renderers.Length; i++)
                bounds.Encapsulate(renderers[i].bounds);

            if (bounds.size.y <= 0.001f) return false;

            float factor = targetHeightMeters / bounds.size.y;
            visualRoot.localScale *= factor;
            return true;
        }

        public bool ValidateBinding()
        {
            bool hasVisual = visualRoot != null &&
                visualRoot.GetComponentsInChildren<Renderer>(true).Length > 0;
            bool hasAnimator = animator != null && animator.runtimeAnimatorController != null;
            bool valid = hasVisual && (!requireAnimatorForProduction || hasAnimator);

            if (logValidation && !valid)
                Debug.LogWarning(
                    "Monster model binding is incomplete. Assign a visible model and, " +
                    "for production, an Animator with its controller.", this);

            return valid;
        }

#if UNITY_EDITOR
        private void OnValidate()
        {
            if (visualRoot == null) visualRoot = transform;
            targetHeightMeters = Mathf.Max(0.1f, targetHeightMeters);
        }
#endif
    }
}
