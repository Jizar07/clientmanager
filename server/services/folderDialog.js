const { exec } = require('child_process');
const path = require('path');

/**
 * Opens a native Windows folder browser dialog using PowerShell
 * Returns the selected folder path or null if cancelled
 */
function openFolderDialog() {
  return new Promise((resolve, reject) => {
    const fs = require('fs');
    const os = require('os');
    const scriptPath = path.join(__dirname, 'folderBrowser.vbs');
    const tempFile = path.join(os.tmpdir(), `folder-${Date.now()}.txt`);

    // Execute VBScript file with wscript (no console window)
    exec(
      `wscript.exe "${scriptPath}" "${tempFile}"`,
      { maxBuffer: 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          console.error('Folder dialog error:', error);
          console.error('stderr:', stderr);
          reject(error);
          return;
        }

        // Read result from temp file
        try {
          const output = fs.readFileSync(tempFile, 'utf8').trim();
          fs.unlinkSync(tempFile); // Clean up

          if (output === 'CANCELLED' || output === '') {
            resolve({ cancelled: true, path: null });
          } else {
            resolve({ cancelled: false, path: output });
          }
        } catch (readError) {
          console.error('Error reading temp file:', readError);
          reject(readError);
        }
      }
    );
  });
}

/**
 * Opens a native Windows file browser dialog for selecting files
 * Supports filtering for ZIP files
 */
function openFileDialog(filter = 'All Files|*.*') {
  return new Promise((resolve, reject) => {
    // PowerShell script to open file browser dialog
    const psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      $dialog = New-Object System.Windows.Forms.OpenFileDialog
      $dialog.Title = "Select a ZIP file or document"
      $dialog.Filter = "ZIP Files (*.zip)|*.zip|PDF Files (*.pdf)|*.pdf|All Files (*.*)|*.*"
      $dialog.FilterIndex = 1
      $dialog.Multiselect = $false
      $result = $dialog.ShowDialog()
      if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
        Write-Output $dialog.FileName
      } else {
        Write-Output "CANCELLED"
      }
    `;

    exec(
      `powershell -NoProfile -ExecutionPolicy Bypass -Command "${psScript.replace(/"/g, '\\"')}"`,
      { maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          console.error('File dialog error:', error);
          reject(error);
          return;
        }

        const output = stdout.trim();

        if (output === 'CANCELLED' || output === '') {
          resolve({ cancelled: true, path: null });
        } else {
          resolve({ cancelled: false, path: output });
        }
      }
    );
  });
}

module.exports = {
  openFolderDialog,
  openFileDialog
};
