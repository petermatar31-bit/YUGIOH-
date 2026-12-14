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
            if (!anchors.TryGetValue(MakeKey(playerId, zoneId), out anchor) || anchor == null)
                return false;

            if (activeMove != null) StopCoroutine(activeMove);
            activeMove = StartCoroutine(MoveRoutine(anchor));
            return true;
        }

        private IEnumerator MoveRoutine(Transform anchor)
        {
            Vector3 startPosition = transform.position;
            Quaternion startRotation = transform.rotation;
            Vector3 targetPosition = anchor.position;
            Quaternion targetRotation = startRotation;

            if (faceArenaCenter)
            {
                Vector3 direction = new Vector3(-targetPosition.x, 0f, -targetPosition.z);
                if (direction.sqrMagnitude > 0.001f)
                    targetRotation = Quaternion.LookRotation(direction.normalized, Vector3.up);
            }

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
            activeMove = null;
        }

        private static string MakeKey(string playerId, string zoneId)
        {
            return playerId + ":" + zoneId;
        }
    }
}
