Set objShell = CreateObject("Shell.Application")
Set objFolder = objShell.BrowseForFolder(0, "Select a folder containing client documents", 0, 0)

Set fso = CreateObject("Scripting.FileSystemObject")
Set outputFile = fso.CreateTextFile(WScript.Arguments(0), True)

If objFolder Is Nothing Then
    outputFile.WriteLine "CANCELLED"
Else
    outputFile.WriteLine objFolder.Self.Path
End If

outputFile.Close
