/**
 * googleDrive.ts
 * Helper functions to communicate directly with Google Drive API v3
 */

const FOLDER_NAME = "LTC_Autosvet_Backups";

export interface DriveFileInfo {
  id: string;
  name: string;
  mimeType: string;
  createdTime: string;
  size?: string;
}

/**
 * Find or create a specific folder in Google Drive
 */
export async function getOrCreateFolderId(accessToken: string): Promise<string> {
  // 1. Search for existing folder
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.folder' and name='${FOLDER_NAME}' and trashed=false&fields=files(id)`;
  const searchRes = await fetch(searchUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!searchRes.ok) {
    const err = await searchRes.json();
    throw new Error(err.error?.message || "Failed to search folder in Google Drive");
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // 2. Folder not found, create new folder
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.json();
    throw new Error(err.error?.message || "Failed to create folder in Google Drive");
  }

  const createData = await createRes.json();
  return createData.id;
}

/**
 * Upload a file to a specific folder on Google Drive
 */
export async function uploadBackupFile(
  accessToken: string,
  fileName: string,
  content: any,
  folderId: string
): Promise<DriveFileInfo> {
  const boundary = "314159265358979323846";
  const metadata = {
    name: fileName,
    mimeType: "application/json",
    parents: [folderId],
  };

  const multipartBody = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    JSON.stringify(content, null, 2),
    `--${boundary}--`,
  ].join("\r\n");

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,createdTime,size",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || "Failed to upload file to Google Drive");
  }

  return await res.json();
}

/**
 * List all backup files inside our specific folder
 */
export async function listBackupFiles(accessToken: string, folderId: string): Promise<DriveFileInfo[]> {
  const q = `'${folderId}' in parents and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&orderBy=createdTime desc&fields=files(id,name,mimeType,createdTime,size)`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || "Failed to list files from Google Drive");
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Download file content using file ID
 */
export async function downloadFileContent(accessToken: string, fileId: string): Promise<any> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error("Failed to download file from Google Drive");
  }

  return await res.json();
}

/**
 * Delete a file in Google Drive
 */
export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const res = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || "Failed to delete file from Google Drive");
  }
}
