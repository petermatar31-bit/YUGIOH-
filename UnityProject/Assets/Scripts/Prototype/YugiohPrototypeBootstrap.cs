using System.Collections.Generic;
using UnityEngine;

namespace YugiohRealisticDuel
{
    /// <summary>Builds a visual-only arena prototype at runtime. No duel rules are implemented here.</summary>
    public sealed class YugiohPrototypeBootstrap : MonoBehaviour
    {
        private Camera tacticalCamera;
        private Camera firstPersonCamera;
        private Camera cinematicCamera;
        private Transform placeholderMonster;
        private UnityMonsterCommandReceiver commandReceiver;
        private Vector3 monsterHome;
        private float walkOffset;
        private readonly Dictionary<string, Transform> zoneAnchors = new Dictionary<string, Transform>();
        private string status = "Prototype arena ready";
        private readonly Color floorColor = new Color(0.075f, 0.095f, 0.13f);
        private readonly Color zoneColor = new Color(0.12f, 0.35f, 0.55f);
        private readonly Color accentColor = new Color(0.25f, 0.78f, 0.95f);

        private void Start()
        {
            BuildArena();
            SetCameraMode(0);
        }

        private void Update()
        {
            if (placeholderMonster == null) return;
            float move = 0f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) move -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) move += 1f;
            if (Mathf.Abs(move) > 0.01f)
            {
                walkOffset = Mathf.Clamp(walkOffset + move * Time.deltaTime * 2f, -2f, 2f);
                placeholderMonster.position = monsterHome + Vector3.right * walkOffset;
                placeholderMonster.rotation = Quaternion.Euler(0f, move > 0 ? 90f : 270f, 0f);
                status = "Placeholder movement demonstration";
            }
            else
            {
                placeholderMonster.position = monsterHome + Vector3.up * (Mathf.Sin(Time.time * 1.5f) * 0.06f);
            }
            if (Input.GetKeyDown(KeyCode.Alpha1)) SetCameraMode(0);
            if (Input.GetKeyDown(KeyCode.Alpha2)) SetCameraMode(1);
            if (Input.GetKeyDown(KeyCode.Alpha3)) SetCameraMode(2);
            if (Input.GetKeyDown(KeyCode.Space)) ResetMonster();
        }

        private void BuildArena()
        {
            CreateLight();
            CreateFloor();
            CreateDuelist("DUELIST A", new Vector3(0f, 0f, -7f), new Color(0.18f, 0.32f, 0.52f));
            CreateDuelist("DUELIST B", new Vector3(0f, 0f, 7f), new Color(0.48f, 0.22f, 0.25f));
            CreateZones(-1);
            CreateZones(1);
            CreateMonsterPlaceholder();
            CreateCommandReceiver();
            CreateCameras();
            CreateLabel("YUGIOH REALISTIC DUEL", new Vector3(0f, 0.04f, 0f), 2.2f, accentColor);
        }

        private void CreateLight()
        {
            var lightObject = new GameObject("Prototype Directional Light");
            var light = lightObject.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.15f;
            lightObject.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
        }

        private void CreateFloor()
        {
            var floor = GameObject.CreatePrimitive(PrimitiveType.Cube);
            floor.name = "Arena Floor";
            floor.transform.position = new Vector3(0f, -0.25f, 0f);
            floor.transform.localScale = new Vector3(18f, 0.5f, 22f);
            SetMaterial(floor, floorColor);
        }

        private void CreateDuelist(string label, Vector3 position, Color color)
        {
            var stand = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            stand.name = label + " Stand";
            stand.transform.position = position + Vector3.up * 0.12f;
            stand.transform.localScale = new Vector3(2.2f, 0.12f, 1.4f);
            SetMaterial(stand, color);
            CreateLabel(label, position + new Vector3(0f, 0.3f, 0f), 1f, Color.white);
        }

        private void CreateZones(int side)
        {
            float z = side * 3f;
            for (int i = 0; i < 5; i++)
            {
                float x = (i - 2) * 2.1f;
                var zone = GameObject.CreatePrimitive(PrimitiveType.Cube);
                zone.name = (side < 0 ? "A" : "B") + " Main Monster Zone " + (i + 1);
                zone.transform.position = new Vector3(x, 0.035f, z);
                zone.transform.localScale = new Vector3(1.75f, 0.07f, 1.35f);
                SetMaterial(zone, zoneColor);

                var anchorObject = new GameObject("Anchor " + (side < 0 ? "A" : "B") + " " + (i + 1));
                anchorObject.transform.position = new Vector3(x, 1.7f, z);
                string playerId = side < 0 ? "p1" : "p2";
                zoneAnchors[playerId + ":monster_" + (i + 1)] = anchorObject.transform;
            }
        }

        private void CreateMonsterPlaceholder()
        {
            var root = new GameObject("Original Placeholder Monster Actor");
            placeholderMonster = root.transform;
            monsterHome = new Vector3(0f, 2f, -3f);
            root.transform.position = monsterHome;
            root.AddComponent<UnityPrototypeMonsterActor>();
            root.AddComponent<UnityMonsterZoneMovement>();
            var body = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            body.name = "Placeholder Body";
            body.transform.SetParent(root.transform, false);
            body.transform.localScale = new Vector3(0.75f, 1.7f, 0.75f);
            SetMaterial(body, new Color(0.24f, 0.28f, 0.42f));
            var head = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            head.name = "Placeholder Head";
            head.transform.SetParent(root.transform, false);
            head.transform.localPosition = new Vector3(0f, 1.85f, 0f);
            head.transform.localScale = new Vector3(0.75f, 0.8f, 0.7f);
            SetMaterial(head, new Color(0.55f, 0.68f, 0.82f));
            var staff = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            staff.name = "Placeholder Staff";
            staff.transform.SetParent(root.transform, false);
            staff.transform.localPosition = new Vector3(0.85f, 0.5f, 0f);
            staff.transform.localRotation = Quaternion.Euler(0f, 0f, 12f);
            staff.transform.localScale = new Vector3(0.08f, 1.55f, 0.08f);
            SetMaterial(staff, new Color(0.72f, 0.58f, 0.25f));
            root.transform.position = monsterHome;
            CreateLabel("TEST MONSTER", new Vector3(0f, 0.04f, -1.1f), 0.9f, accentColor);
        }

        private void CreateCommandReceiver()
        {
            var receiverObject = new GameObject("Presentation Command Receiver");
            commandReceiver = receiverObject.AddComponent<UnityMonsterCommandReceiver>();
            commandReceiver.RegisterActor("dark-magician-placeholder", placeholderMonster);
            var movement = placeholderMonster.GetComponent<UnityMonsterZoneMovement>();
            foreach (var entry in zoneAnchors)
            {
                int separator = entry.Key.IndexOf(':');
                string playerId = entry.Key.Substring(0, separator);
                string zoneId = entry.Key.Substring(separator + 1);
                movement.RegisterZone(playerId, zoneId, entry.Value);
            }
        }

        private void CreateCameras()
        {
            tacticalCamera = CreateCamera("Tactical Third Person Camera", new Vector3(0f, 13f, -18f), Vector3.zero, 48f);
            firstPersonCamera = CreateCamera("First Person Inspection Camera", new Vector3(0f, 3.1f, -1.7f), new Vector3(0f, 2.3f, -3f), 58f);
            cinematicCamera = CreateCamera("Cinematic Camera", new Vector3(-7f, 5f, -8f), new Vector3(0f, 1.8f, -3f), 42f);
        }

        private Camera CreateCamera(string objectName, Vector3 position, Vector3 target, float fieldOfView)
        {
            var cameraObject = new GameObject(objectName);
            var camera = cameraObject.AddComponent<Camera>();
            cameraObject.transform.position = position;
            cameraObject.transform.LookAt(target);
            camera.fieldOfView = fieldOfView;
            camera.enabled = false;
            return camera;
        }

        private void SetCameraMode(int mode)
        {
            if (tacticalCamera == null) return;
            tacticalCamera.enabled = mode == 0;
            firstPersonCamera.enabled = mode == 1;
            cinematicCamera.enabled = mode == 2;
            status = mode == 0 ? "Third-person tactical view" : mode == 1 ? "First-person inspection view" : "Cinematic view";
        }

        private void SetMaterial(GameObject target, Color color)
        {
            var renderer = target.GetComponent<Renderer>();
            if (renderer == null) return;
            var material = new Material(Shader.Find("Standard"));
            material.color = color;
            renderer.material = material;
        }

        private void CreateLabel(string value, Vector3 position, float size, Color color)
        {
            var labelObject = new GameObject("Label - " + value);
            labelObject.transform.position = position;
            labelObject.transform.rotation = Quaternion.Euler(90f, 0f, 0f);
            var text = labelObject.AddComponent<TextMesh>();
            text.text = value;
            text.characterSize = size * 0.12f;
            text.fontSize = 64;
            text.anchor = TextAnchor.MiddleCenter;
            text.alignment = TextAlignment.Center;
            text.color = color;
        }

        private void ResetMonster()
        {
            walkOffset = 0f;
            if (placeholderMonster == null) return;
            placeholderMonster.position = monsterHome;
            placeholderMonster.rotation = Quaternion.identity;
            status = "Placeholder returned to its display anchor";
        }

        private void OnGUI()
        {
            GUI.Box(new Rect(12, 12, 270, 82), "YUGIOH REALISTIC DUEL\nVISUAL PROTOTYPE");
            GUI.Label(new Rect(24, 52, 245, 24), status);
            float y = Screen.height - 58f;
            if (GUI.Button(new Rect(12, y, 112, 42), "TACTICAL")) SetCameraMode(0);
            if (GUI.Button(new Rect(132, y, 112, 42), "FIRST PERSON")) SetCameraMode(1);
            if (GUI.Button(new Rect(252, y, 112, 42), "CINEMATIC")) SetCameraMode(2);
            if (GUI.Button(new Rect(Screen.width - 124, y, 112, 42), "RESET ACTOR")) ResetMonster();
        }
    }
}
