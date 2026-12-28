# Sode Sleeve Rig 1.0.0

Sode Sleeve Rig helps a loose sleeve hang down while the arm twists inside it. It generates the rig on the NDMF build copy and uses Modular Avatar to attach it to the humanoid arm. Add the setup component as an override on a linked outfit prefab.

## Install with Creator Companion

1. Add the Pixel20012 VPM listing and install **Sode Sleeve Rig** in your avatar project. [Pixel20012 VPM listing](https://pixel20012.github.io/vpm/index.json)
2. The package uses VRChat SDK Avatars, Modular Avatar, and NDMF. If Creator Companion cannot find the MA dependencies, add the official Modular Avatar repository. [Modular Avatar installation](https://modular-avatar.nadena.dev/docs/intro)

If you previously imported the standalone **Sode Sleeve Rig NDMF** `.unitypackage`, move `Assets/Pixel/Sode Sleeve Rig NDMF` outside the project while Unity is closed. Install through Creator Companion before reopening Unity. The VPM package reuses the setup component's GUID so existing references can resolve to the installed copy.

## Set up an outfit

1. Select the outfit root under the humanoid avatar. For Lapwing's test outfit, select `watsumeeri_lapwing`.
2. In **Add Component**, choose **Pixel → Sode Sleeve Rig (NDMF)**. Keep the outfit's existing **MA Merge Armature**. Both sleeves are enabled by default. Turn off **Right Sleeve** to start with the left.
3. Build normally, or use **Tools → Modular Avatar → Manual bake avatar** to inspect a separate built copy in Unity. On that copy, twist the forearm around its length with the wrist center held in place. The sleeve should hold its roll and still follow the arm when you bend the elbow.

## Supported rigs

The tool finds weighted `sleeve` or `sode` chains directly under mapped upper-arm or forearm bones. It also finds the weighted arm bone and direct `twist` or `roll` bones. Separate outfit armatures use the outfit's MA bone mapping. Outfits already skinned to the avatar's humanoid armature can use the same detection.

Use a resting pose with the arms away from vertical and positive, uniform scale. When an arm points straight up or down, the sleeve can flip because scene up and the arm axis line up. If a segment is skipped, check the Unity Console for `[Sode Sleeve Rig]` warnings.
