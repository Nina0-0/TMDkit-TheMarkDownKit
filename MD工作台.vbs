Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
pyScript = dir & "\app\server.py"

On Error Resume Next
shell.Run "pythonw """ & pyScript & """", 0, False
If Err.Number <> 0 Then
    Err.Clear
    shell.Run "pyw """ & pyScript & """", 0, False
End If
If Err.Number <> 0 Then
    Err.Clear
    shell.Run "python """ & pyScript & """", 0, False
End If
On Error GoTo 0
