"""Create an Apple Shortcuts workflow. Only returns text to the invoking app."""
import plistlib
from pathlib import Path

actions = []
references = {}
for index, field in enumerate(("Network Name", "BSSID")):
    uid = f"8E5A112E-A26D-43DE-AC11-91AAAABDABB{index}"
    actions.append({
        "WFWorkflowActionIdentifier": "is.workflow.actions.getwifi",
        "WFWorkflowActionParameters": {
            "WFNetworkDetailsNetwork": "Wi-Fi",
            "WFWiFiDetail": field,
            "UUID": uid,
        },
    })
    references["{%d, 1}" % (index * 2)] = {
        "Type": "ActionOutput", "OutputUUID": uid, "OutputName": field
    }
actions.append({
    "WFWorkflowActionIdentifier": "is.workflow.actions.gettext",
    "WFWorkflowActionParameters": {
        "WFTextActionText": {
            "WFSerializationType": "WFTextTokenString",
            "Value": {"string": "\ufffc\n\ufffc", "attachmentsByRange": references},
        }
    },
})
workflow = {
    "WFWorkflowName": "KHub WiFi",
    "WFWorkflowMinimumClientVersion": 900,
    "WFWorkflowMinimumClientVersionString": "900",
    "WFWorkflowIcon": {"WFWorkflowIconStartColor": 463140863, "WFWorkflowIconGlyphNumber": 59511},
    "WFWorkflowTypes": [],
    "WFWorkflowInputContentItemClasses": [],
    "WFWorkflowActions": actions,
}
Path("KHub WiFi.shortcut").write_bytes(plistlib.dumps(workflow, fmt=plistlib.FMT_BINARY))
