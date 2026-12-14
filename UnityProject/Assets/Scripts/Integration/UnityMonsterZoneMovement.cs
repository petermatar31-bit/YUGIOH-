using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace YugiohRealisticDuel
{
    /// <summary>
    /// Presentation-only movement to scene-authored monster-zone anchors.
    /// Zone IDs are resolved locally; commands cannot supply arbitrary positions.
    /// </summary>
    public sealed class UnityMonsterZoneMovement : MonoBehaviour
    {
        [SerializeField, Min(0.05f)] private float moveDuration = 0.65f;
        [SerializeField] private bool faceArenaCenter = true;

        private readonly Dictionary<string, Transform> anchors =
            new Dictionary<string, Transform>();
        private Coroutine activeMove;

        public void RegisterZone(string playerId, string zoneId, Transform anchor)
        {
            if (string.IsNullOrWhiteSpace(playerId) ||
                string.IsNullOrWhiteSpace(zoneId) || anchor == null)
                throw new System.ArgumentException("Player, zone, and anchor are required.");

            anchors[MakeKey(playerId, zoneId)] = anchor;
        }

        public bool MoveToZone(string playerId, string zoneId)
        {
            Transform anchor;
            if (!TryGetAnchor(playerId, zoneId, out anchor)) return false;

            if (activeMove != null) StopCoroutine(activeMove);
            activeMove = StartCoroutine(MoveRoutine(anchor));
            return true;
        }

        /// <summary>
        /// Turns an actor in place to the scene-authored orientation of its
        /// current zone. No client-supplied Euler angles or world coordinates
        /// are accepted.
        /// </summary>
        public bool TurnToZone(string playerId, string zoneId)
        {
            Transform anchor;
            if (!TryGetAnchor(playerId, zoneId, out anchor)) return false;

            if (activeMove != null) StopCoroutine(activeMove);
            activeMove = StartCoroutine(TurnRoutine(anchor.rotation));
            return true;
        }

        private bool TryGetAnchor(string playerId, string zoneId, out Transform anchor)
        {
            anchor = null;
            return !string.IsNullOrWhiteSpace(playerId) &&
                !string.IsNullOrWhiteSpace(zoneId) &&
                anchors.TryGetValue(MakeKey(playerId, zoneId), out anchor) &&
                anchor != null;
        }

        /// <summary>
        /// Rotates in place toward a registered scene actor, for targeted
        /// attack presentation. The target must be resolved by the receiver;
        /// no position or rotation is accepted from command JSON.
        /// </summary>
        public bool TurnToward(Transform target)
        {
            return TurnToward(target, null);
        }

        /// <summary>
        /// Rotates toward a resolved scene actor, then invokes the optional
        /// completion callback. The callback runs after the turn animation
        /// coroutine reaches its final rotation.
        /// </summary>
        public bool TurnToward(Transform target, Action onComplete)
        {
            if (target == null) return false;

            Vector3 direction = target.position - transform.position;
            direction.y = 0f;
            if (direction.sqrMagnitude <= 0.001f) return false;

            Quaternion targetRotation = Quaternion.LookRotation(direction.normalized, Vector3.up);
            if (activeMove != null) StopCoroutine(activeMove);
            activeMove = StartCoroutine(TurnRoutine(targetRotation, onComplete));
            return true;
        }

        private IEnumerator MoveRoutine(Transform anchor)
        {
            Vector3 startPosition = transform.position;
            Quaternion startRotation = transform.rotation;
            Vector3 targetPosition = anchor.position;
            Quaternion targetRotation = faceArenaCenter
                ? GetArenaFacing(anchor.position, startRotation)
                : anchor.rotation;

            yield return AnimateTransform(startPosition, targetPosition,
                startRotation, targetRotation);
            activeMove = null;
        }

        private IEnumerator TurnRoutine(Quaternion targetRotation, Action onComplete = null)
        {
            yield return AnimateTransform(transform.position, transform.position,
                transform.rotation, targetRotation);
            activeMove = null;
            if (onComplete != null) onComplete();
        }

        private IEnumerator AnimateTransform(Vector3 startPosition, Vector3 targetPosition,
            Quaternion startRotation, Quaternion targetRotation)
        {
            float elapsed = 0f;
            while (elapsed < moveDuration)
            {
                elapsed += Time.deltaTime;
                float t = Mathf.Clamp01(elapsed / moveDuration);
                transform.position = Vector3.Lerp(startPosition, targetPosition, t);
                transform.rotation = Quaternion.Slerp(startRotation, targetRotation, t);
                yield return null;
            }

            transform.SetPositionAndRotation(targetPosition, targetRotation);
        }

        private Quaternion GetArenaFacing(Vector3 targetPosition, Quaternion fallback)
        {
            Vector3 direction = new Vector3(-targetPosition.x, 0f, -targetPosition.z);
            return direction.sqrMagnitude > 0.001f
                ? Quaternion.LookRotation(direction.normalized, Vector3.up)
                : fallback;
        }

        private static string MakeKey(string playerId, string zoneId)
        {
            return playerId + ":" + zoneId;
        }
    }
}
