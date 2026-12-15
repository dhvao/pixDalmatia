# Authoring templates

| Example | What to build | How to find it |
| --- | --- | --- |
| [First courtyard](split-block-brief.md#first-exercise-for-a-local-model) | One named square in the existing map, one tree and one bench | Paste the exercise into a local model and try its four insertions in a scratch copy. |
| [First Kaptol exercise](split-block-brief.md#first-kaptol-exercise) | A named court, tree and bench on the Zagreb map | Give the local model one file and two insertion points. Use the [Zagreb terrain guide](split-authoring.md#extending-zagreb) for larger plots. |
| [Dyers’ Court](split-dyers-court.patch) | Twelve more columns, a street connection, two house terraces, a named square, vats and drying rails | Apply in a copy and choose Dyers’ Court in the expanded map. |
| [Brass Courier](player-brass-courier.patch) | A selectable playable body using the current cloak dye, lantern light and cast pose | Apply in a copy, open the character editor and pick **Courier rig** under **Head**. |

Give a smaller model the [district assignment template](split-block-brief.md) and the [authoring guide](split-authoring.md). The guide includes preview commands, collision conventions and a playtest route. Run `sh tools/check-templates.sh` to apply and verify both worked patches in separate copies. The first courtyard has its own expected rows and walking route in the brief.

The shipped game also contains two waterfront references. Use the Outer Mole when laying out a long quay, and Hotel Marjan when adding motion to a static building. [Waterfront examples](split-authoring.md#waterfront-examples)
