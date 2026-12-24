#Requires AutoHotkey v2.0

; double click script file to start and press F8 to trigger it when in KempeRig Manager with the start preset selected

DEFAULT_START := "1-1"
DEFAULT_COUNT := 5
NEXT_KEY      := "{Down}"

running := false
lastStart := DEFAULT_START
lastCount := DEFAULT_COUNT

Esc:: {
    global running := false
    ToolTip("Stopped")
    SetTimer(() => ToolTip(), -1500)
}

; Click/select the starting preset in the Rig Manager list, then press F8
F8:: {
    global running := true, lastStart, lastCount
    winId := WinGetID("A")
    listCtrl := ControlGetFocus("ahk_id " . winId) ; Remember the list control

    ibStart := InputBox("Enter starting Bank-Slot (e.g. 5-1):", "Start Preset", "w300 h130", lastStart)
    if (ibStart.Result != "OK" || !RegExMatch(Trim(ibStart.Value), "^(\d{1,3})-([1-5])$", &m)) {
        running := false
        return
    }
    startBank := Integer(m[1])
    startSlot := Integer(m[2])
    lastStart := Trim(ibStart.Value)

    ibCount := InputBox("How many presets to rename?", "Preset Count", "w300 h130", String(lastCount))
    if (ibCount.Result != "OK" || !RegExMatch(Trim(ibCount.Value), "^\d+$") || Integer(Trim(ibCount.Value)) < 1) {
        running := false
        return
    }
    count := Integer(Trim(ibCount.Value))
    lastCount := count

    ; Re-focus Rig Manager after the InputBoxes close
    WinActivate("ahk_id " . winId)
    WinWaitActive("ahk_id " . winId, , 2)
    if (listCtrl)
        ControlFocus(listCtrl, "ahk_id " . winId)
    Sleep(120)

    startPreset := (startBank - 1) * 5 + startSlot

    Loop count {
        if (!running)
            break

        presetNum := startPreset + A_Index - 1
        bank := Ceil(presetNum / 5)
        slot := Mod(presetNum - 1, 5) + 1

        if (bank < 100) {
            bankCode := Format("{:02}", bank)
        } else {
            tens := Floor((bank - 100) / 10)
            ones := Mod(bank - 100, 10)
            bankCode := Chr(65 + tens) . ones
        }
        prefix := bankCode . slot

        ; 1. F2 -> copy existing name
        A_Clipboard := ""
        Send("{F2}")
        Sleep(120)
        Send("^a")
        Sleep(50)
        Send("^c")
        if !ClipWait(1) {
            MsgBox("Clipboard read failed at preset #" . presetNum)
            running := false
            break
        }

        ; 2. Strip existing prefix and prepend new prefix
        cleanName := Trim(RegExReplace(A_Clipboard, "^[A-Z0-9]\d{2}\s+", ""))
        newName := prefix . " " . cleanName

        ; 3. Paste & commit
        A_Clipboard := newName
        ClipWait(1)
        Send("^v")
        Sleep(80)
        Send("{Enter}")
        Sleep(350)

        ; 4. Restore focus to the preset list control, then move down
        if (listCtrl)
            ControlFocus(listCtrl, "ahk_id " . winId)
        Sleep(60)
        Send(NEXT_KEY)
        Sleep(150)
    }
    running := false
    ToolTip("Done!")
    SetTimer(() => ToolTip(), -2000)
}