using System.Collections;
using UnityEngine;

namespace YugiohRealisticDuel
{
    /// <summary>
    /// Lightweight placeholder motion so the prototype actor can respond before
    /// a production rig and Animator Controller are available.
    /// </summary>
    public sealed class UnityPrototypeMonsterActor : MonoBehaviour
    {
        [SerializeField] private float actionDuration = 0.55f;
        private Vector3 homePosition;
        private Quaternion homeRotation;
        private Vector3 homeScale;
        private Coroutine activeAction;

        private void Awake()
        {
            homePosition = transform.position;
            homeRotation = transform.rotation;
            homeScale = transform.localScale;
        }

        public void PlayAction(string action)
        {
            if (activeAction != null) StopCoroutine(activeAction);
            activeAction = StartCoroutine(PlayActionRoutine(action));
        }

        private IEnumerator PlayActionRoutine(string action)
        {
            switch (action)
            {
                case "summon":
                    yield return AnimateScale(Vector3.zero, homeScale, actionDuration);
                    yield return AnimatePosition(homePosition + Vector3.down * 2.2f, homePosition, actionDuration);
                    break;
                case "walk":
                    yield return AnimatePosition(transform.position, transform.position + transform.forward * 1.5f, actionDuration);
                    break;
                case "turn":
                    yield return AnimateRotation(transform.rotation, transform.rotation * Quaternion.Euler(0f, 180f, 0f), actionDuration);
                    break;
                case "attack":
                    Vector3 attackStart = transform.position;
                    yield return AnimatePosition(attackStart, attackStart + transform.forward * 1.8f, actionDuration * 0.45f);
                    yield return AnimatePosition(transform.position, attackStart, actionDuration * 0.55f);
                    break;
                case "damage_reaction":
                    Vector3 damageStart = transform.position;
                    yield return AnimatePosition(damageStart, damageStart - transform.right * 0.65f, actionDuration * 0.4f);
                    yield return AnimatePosition(transform.position, damageStart, actionDuration * 0.6f);
                    break;
                case "victory":
                    Vector3 victoryStart = transform.position;
                    yield return AnimatePosition(victoryStart, victoryStart + Vector3.up * 0.8f, actionDuration * 0.45f);
                    yield return AnimatePosition(transform.position, victoryStart, actionDuration * 0.55f);
                    break;
                case "defeat":
                    yield return AnimateRotation(transform.rotation, transform.rotation * Quaternion.Euler(0f, 0f, 18f), actionDuration);
                    break;
                case "destruction":
                    yield return AnimateScale(transform.localScale, homeScale * 0.15f, actionDuration);
                    yield return AnimateScale(transform.localScale, homeScale, actionDuration);
                    break;
                case "idle":
                    yield return AnimatePosition(transform.position, homePosition, actionDuration);
                    yield return AnimateRotation(transform.rotation, homeRotation, actionDuration);
                    yield return AnimateScale(transform.localScale, homeScale, actionDuration);
                    break;
            }
            activeAction = null;
        }

        private IEnumerator AnimatePosition(Vector3 from, Vector3 to, float duration)
        {
            float elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                transform.position = Vector3.Lerp(from, to, Mathf.Clamp01(elapsed / duration));
                yield return null;
            }
            transform.position = to;
        }

        private IEnumerator AnimateRotation(Quaternion from, Quaternion to, float duration)
        {
            float elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                transform.rotation = Quaternion.Slerp(from, to, Mathf.Clamp01(elapsed / duration));
                yield return null;
            }
            transform.rotation = to;
        }

        private IEnumerator AnimateScale(Vector3 from, Vector3 to, float duration)
        {
            float elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                transform.localScale = Vector3.Lerp(from, to, Mathf.Clamp01(elapsed / duration));
                yield return null;
            }
            transform.localScale = to;
        }
    }
}
