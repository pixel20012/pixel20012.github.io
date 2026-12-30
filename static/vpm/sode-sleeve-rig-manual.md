# Sode Sleeve Rig 1.1.0

Sode Sleeve Rig helps a loose sleeve hang down while the arm twists inside it. It generates the rig on the NDMF build copy and uses Modular Avatar to attach it to the humanoid arm. Add the setup component as an override on a linked outfit prefab.

## Install with Creator Companion

1. Add the Pixel20012 VPM listing and install **Sode Sleeve Rig** in your avatar project. [Pixel20012 VPM listing](https://pixel20012.github.io/vpm/index.json)
2. The package uses VRChat SDK Avatars, Modular Avatar, and NDMF. If Creator Companion cannot find the MA dependencies, add the official Modular Avatar repository. [Modular Avatar installation](https://modular-avatar.nadena.dev/docs/intro)

If you previously imported the standalone **Sode Sleeve Rig NDMF** `.unitypackage`, move `Assets/Pixel/Sode Sleeve Rig NDMF` outside the project while Unity is closed. Install through Creator Companion before reopening Unity. The VPM package reuses the setup component's GUID so existing references can resolve to the installed copy.

## Set up an outfit

1. Select the outfit root under the humanoid avatar. For Lapwing's test outfit, select `watsumeeri_lapwing`.
2. In **Add Component**, choose **Pixel → Sode Sleeve Rig (NDMF)**. Keep the outfit's existing **MA Merge Armature**. Both sleeves are enabled by default. Turn off **Right Sleeve** to start with the left.
3. Expand the outfit armature and find the first bone of the hanging sleeve chain directly beneath the upper arm or forearm. Set **Sleeve Bone Keywords** on this outfit. Each yukata can use different names. Keep the original bone names and prefab links intact.
4. Build normally, or use **Tools → Modular Avatar → Manual bake avatar** to inspect a separate built copy in Unity. On that copy, twist the forearm around its length with the wrist center held in place. The sleeve should hold its roll and still follow the arm when you bend the elbow. Try folding the hands in front to check the drape. The rig preserves the sleeve's starting angle.

## Choose the right bones

| Sleeve root names in the Hierarchy | Sleeve Bone Keywords | Match Full Bone Names |
| --- | --- | --- |
| `sleeve_L`, `sode_R` | `sleeve, sode` (default) | Off |
| `長袖.L`, `長袖.R` | `長袖` | Off |
| `Cloth_L`, `Cloth_R` with nearby `Cloth_L_Ribbon` | `Cloth_L, Cloth_R` | On |

Matching ignores capitalization. Separate alternatives with commas or `、`. Replacing the defaults limits the search to your entries. An empty field skips the outfit. If the search catches other accessories, enter the complete left and right names and enable **Match Full Bone Names**.

For example, enter `Cuff` for `Watsumeeri_Cuff_L` and `Watsumeeri_Cuff_R`. Use `Cuff, sleeve_upper` to include the upper sleeves on that outfit too.

## Checking the preview

Unity can show the arm twist before the VRChat constraint updates in Edit Mode. If the sleeve appears to rotate with the arm, check **Execute VRChat Constraints in Edit Mode** in the SDK settings and confirm the result in Play Mode on a built copy.

## Supported rigs

The tool finds matching chains directly under mapped upper-arm or forearm bones. The outfit mesh must use the chain root or one of its descendants. It also finds the weighted arm bone and direct `twist` or `roll` bones. Separate outfit armatures use the outfit's MA bone mapping. Outfits already skinned to the avatar's humanoid armature can use the same detection.

Use a resting pose with the arms away from vertical and positive, uniform scale. When an arm points straight up or down, the sleeve can flip because scene up and the arm axis line up. If a segment is skipped, check the Unity Console for `[Sode Sleeve Rig]` warnings.
