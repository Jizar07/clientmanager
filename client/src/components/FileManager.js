import React, { useState, useEffect } from 'react';
import { FaTable, FaTh, FaFolder, FaUpload, FaSync, FaSearch, FaFilter, FaFilePdf, FaFileWord, FaFileExcel, FaFile, FaTrash, FaTag, FaStickyNote, FaEye, FaTimes, FaDownload, FaFileAlt, FaFileImage, FaFileArchive, FaFileCode, FaFileVideo, FaFileAudio, FaChevronRight, FaChevronDown, FaFolderOpen } from 'react-icons/fa';
import './FileManager.css';

function FileManager({ client, onUpdate }) {
  const [viewMode, setViewMode] = useState('table'); // table, grid, tree
  const [files, setFiles] = useState([]);
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterTag, setFilterTag] = useState('all');
  const [sortField, setSortField] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [selectedFile, setSelectedFile] = useState(null);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [showOrganizeModal, setShowOrganizeModal] = useState(false);
  const [organizationAnalysis, setOrganizationAnalysis] = useState(null);
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    if (client.documents) {
      const enhancedFiles = client.documents.map((doc, idx) => ({
        ...doc,
        id: idx,
        tags: doc.tags || [],
        notes: doc.notes || '',
        dateModified: doc.dateModified || new Date().toISOString()
      }));
      setFiles(enhancedFiles);
      setFilteredFiles(enhancedFiles);
    }
  }, [client]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [files, searchQuery, filterType, filterTag, sortField, sortOrder]);

  const applyFiltersAndSort = () => {
    let result = [...files];

    // Search filter
    if (searchQuery) {
      result = result.filter(file =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Type filter
    if (filterType !== 'all') {
      result = result.filter(file => file.type === filterType);
    }

    // Tag filter
    if (filterTag !== 'all') {
      result = result.filter(file => file.tags.includes(filterTag));
    }

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (sortField === 'name') {
        return sortOrder === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      } else if (sortField === 'dateModified') {
        return sortOrder === 'asc'
          ? new Date(aVal) - new Date(bVal)
          : new Date(bVal) - new Date(aVal);
      }
      return 0;
    });

    setFilteredFiles(result);
  };

  const handleOpenFile = async (file) => {
    try {
      console.log('Attempting to open file:', file.path);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/files/open', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ filePath: file.path })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error:', errorText);
        alert(`Failed to open file: ${response.status} ${response.statusText}`);
        return;
      }

      const data = await response.json();
      console.log('Server response:', data);

      if (!data.success) {
        alert(data.message || data.error || 'Failed to open file');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getFileIcon = (type) => {
    const ext = type?.toLowerCase();

    // Documents
    if (ext === '.pdf') return <FaFilePdf className="file-icon-color pdf" />;
    if (['.doc', '.docx'].includes(ext)) return <FaFileWord className="file-icon-color word" />;
    if (['.xls', '.xlsx'].includes(ext)) return <FaFileExcel className="file-icon-color excel" />;

    // Images
    if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp', '.ico', '.tiff', '.tif'].includes(ext)) {
      return <FaFileImage className="file-icon-color image" />;
    }

    // Archives
    if (['.zip', '.rar', '.7z', '.tar', '.gz', '.bz2'].includes(ext)) {
      return <FaFileArchive className="file-icon-color archive" />;
    }

    // Code files
    if (['.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.json', '.xml', '.py', '.java', '.c', '.cpp', '.cs', '.php', '.rb'].includes(ext)) {
      return <FaFileCode className="file-icon-color code" />;
    }

    // Video
    if (['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv', '.webm', '.m4v'].includes(ext)) {
      return <FaFileVideo className="file-icon-color video" />;
    }

    // Audio
    if (['.mp3', '.wav', '.flac', '.aac', '.ogg', '.wma', '.m4a'].includes(ext)) {
      return <FaFileAudio className="file-icon-color audio" />;
    }

    // Text files
    if (['.txt', '.md', '.log', '.csv'].includes(ext)) {
      return <FaFileAlt className="file-icon-color text" />;
    }

    // Default
    return <FaFile className="file-icon-color" />;
  };

  const getFileTypes = () => {
    const types = new Set(files.map(f => f.type));
    return ['all', ...Array.from(types)];
  };

  const getAllTags = () => {
    const tags = new Set();
    files.forEach(f => f.tags.forEach(t => tags.add(t)));
    return ['all', ...Array.from(tags)];
  };

  const handleAddNote = () => {
    if (!selectedFile) return;

    const updatedFiles = files.map(f =>
      f.id === selectedFile.id ? { ...f, notes: noteText } : f
    );
    setFiles(updatedFiles);
    setShowNoteModal(false);
    setNoteText('');
    setSelectedFile(null);
    // TODO: Save to backend
  };

  const handleAddTag = () => {
    if (!selectedFile || !tagInput.trim()) return;

    const updatedFiles = files.map(f =>
      f.id === selectedFile.id
        ? { ...f, tags: [...new Set([...f.tags, tagInput.trim()])] }
        : f
    );
    setFiles(updatedFiles);
    setTagInput('');
    // TODO: Save to backend
  };

  const handleRemoveTag = (fileId, tag) => {
    const updatedFiles = files.map(f =>
      f.id === fileId ? { ...f, tags: f.tags.filter(t => t !== tag) } : f
    );
    setFiles(updatedFiles);
    // TODO: Save to backend
  };

  const handleDeleteFile = (fileId) => {
    if (!window.confirm('Are you sure you want to remove this file?')) return;

    const updatedFiles = files.filter(f => f.id !== fileId);
    setFiles(updatedFiles);
    // TODO: Save to backend
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();

      selectedFiles.forEach(file => {
        formData.append('files', file);
      });
      formData.append('clientId', client.id);

      const response = await fetch('http://localhost:5500/api/files/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      if (data.success && data.files) {
        // Add uploaded files to the list
        const newFiles = data.files.map((file, idx) => ({
          id: files.length + idx,
          name: file.name,
          path: file.path,
          type: file.type,
          size: file.size,
          tags: [],
          notes: '',
          dateModified: new Date().toISOString()
        }));

        setFiles([...files, ...newFiles]);
        alert(`Successfully uploaded ${newFiles.length} file(s)`);

        // Notify parent to refresh
        if (onUpdate) {
          onUpdate();
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload files. Please try again.');
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleOrganizeClick = async () => {
    if (files.length === 0) {
      alert('No files to organize');
      return;
    }

    setIsOrganizing(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/files/analyze-organization', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ clientId: client.id })
      });

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      const data = await response.json();
      if (data.success && data.analysis) {
        console.log('Analysis data:', data.analysis);

        // Check if there are any files to organize
        if (!data.analysis.proposedChanges || data.analysis.proposedChanges.length === 0) {
          alert('All files are already organized! No changes needed.');
          setIsOrganizing(false);
          return;
        }

        setOrganizationAnalysis(data.analysis);
        setShowOrganizeModal(true);
      }
    } catch (error) {
      console.error('Organization analysis error:', error);
      alert('Failed to analyze files. Please try again.');
    } finally {
      setIsOrganizing(false);
    }
  };

  const handleConfirmOrganization = async () => {
    if (!organizationAnalysis || !organizationAnalysis.proposedChanges) return;

    setIsOrganizing(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/files/organize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          clientId: client.id,
          proposedChanges: organizationAnalysis.proposedChanges
        })
      });

      if (!response.ok) {
        throw new Error('Organization failed');
      }

      const data = await response.json();
      if (data.success) {
        alert(`Successfully organized ${data.results.movedCount} files!`);
        setShowOrganizeModal(false);
        setOrganizationAnalysis(null);

        // Refresh data
        if (onUpdate) {
          onUpdate();
        }
      }
    } catch (error) {
      console.error('Organization error:', error);
      alert('Failed to organize files. Please try again.');
    } finally {
      setIsOrganizing(false);
    }
  };

  return (
    <div className="file-manager">
      {/* Toolbar */}
      <div className="file-manager-toolbar">
        <div className="toolbar-left">
          <div className="search-box">
            <FaSearch />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            {getFileTypes().map(type => (
              <option key={type} value={type}>
                {type === 'all' ? 'All Types' : type.toUpperCase()}
              </option>
            ))}
          </select>

          <select value={filterTag} onChange={(e) => setFilterTag(e.target.value)}>
            {getAllTags().map(tag => (
              <option key={tag} value={tag}>
                {tag === 'all' ? 'All Tags' : tag}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-right">
          <div className="view-switcher">
            <button
              className={viewMode === 'table' ? 'active' : ''}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <FaTable />
            </button>
            <button
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => setViewMode('grid')}
              title="Grid View"
            >
              <FaTh />
            </button>
            <button
              className={viewMode === 'tree' ? 'active' : ''}
              onClick={() => setViewMode('tree')}
              title="Folder Tree"
            >
              <FaFolder />
            </button>
          </div>

          <button
            className="btn-toolbar"
            title="Auto-Organize Files"
            onClick={handleOrganizeClick}
            disabled={isOrganizing}
          >
            <FaSync /> {isOrganizing ? 'Analyzing...' : 'Auto-Organize'}
          </button>

          <button
            className="btn-toolbar"
            title="Upload Files"
            onClick={handleUploadClick}
            disabled={isUploading}
          >
            <FaUpload /> {isUploading ? 'Uploading...' : 'Upload'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileUpload}
            accept="*/*"
          />
        </div>
      </div>

      {/* File Display */}
      {filteredFiles.length === 0 ? (
        <div className="empty-files">
          <FaFileAlt className="empty-icon" />
          <h3>No files found</h3>
          <p>Try adjusting your search or filters</p>
        </div>
      ) : (
        <>
          {viewMode === 'table' && (
            <div className="file-table-container">
              <table className="file-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name')}>
                      Name {sortField === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                    </th>
                    <th>Type</th>
                    <th>Tags</th>
                    <th onClick={() => handleSort('dateModified')}>
                      Modified {sortField === 'dateModified' && (sortOrder === 'asc' ? '↑' : '↓')}
                    </th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.map(file => (
                    <tr key={file.id}>
                      <td className="file-name-cell">
                        {getFileIcon(file.type)}
                        <div className="file-name-info">
                          <span className="file-name">{file.name}</span>
                          <span className="file-path">{file.path}</span>
                        </div>
                      </td>
                      <td>
                        <span className="file-type-badge">{file.type}</span>
                      </td>
                      <td>
                        <div className="tags-cell">
                          {file.tags.map(tag => (
                            <span key={tag} className="tag">
                              {tag}
                              <FaTimes
                                onClick={() => handleRemoveTag(file.id, tag)}
                                className="tag-remove"
                              />
                            </span>
                          ))}
                          <button
                            className="btn-add-tag-small"
                            onClick={() => {
                              setSelectedFile(file);
                              setShowTagModal(true);
                            }}
                          >
                            <FaTag /> Add
                          </button>
                        </div>
                      </td>
                      <td>{new Date(file.dateModified).toLocaleDateString()}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="btn-action"
                            onClick={() => handleOpenFile(file)}
                            title="Open"
                          >
                            <FaEye />
                          </button>
                          <button
                            className="btn-action"
                            onClick={() => {
                              setSelectedFile(file);
                              setNoteText(file.notes);
                              setShowNoteModal(true);
                            }}
                            title="Add Note"
                          >
                            <FaStickyNote />
                          </button>
                          <button
                            className="btn-action delete"
                            onClick={() => handleDeleteFile(file.id)}
                            title="Delete"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {viewMode === 'grid' && (
            <div className="file-grid">
              {filteredFiles.map(file => (
                <div key={file.id} className="file-card">
                  <div className="file-card-icon">
                    {getFileIcon(file.type)}
                  </div>
                  <div className="file-card-name">{file.name}</div>
                  <div className="file-card-tags">
                    {file.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="tag-small">{tag}</span>
                    ))}
                  </div>
                  <div className="file-card-actions">
                    <button onClick={() => handleOpenFile(file)} title="Open">
                      <FaEye />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedFile(file);
                        setNoteText(file.notes);
                        setShowNoteModal(true);
                      }}
                      title="Note"
                    >
                      <FaStickyNote />
                    </button>
                    <button onClick={() => handleDeleteFile(file.id)} title="Delete">
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {viewMode === 'tree' && (
            <div className="file-tree">
              <FolderTreeView files={filteredFiles} onOpenFile={handleOpenFile} onDeleteFile={handleDeleteFile} />
            </div>
          )}
        </>
      )}

      {/* Note Modal */}
      {showNoteModal && (
        <div className="modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Add Note to {selectedFile?.name}</h3>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter your note here..."
              rows="5"
            />
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowNoteModal(false)}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleAddNote}>
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tag Modal */}
      {showTagModal && (
        <div className="modal-overlay" onClick={() => setShowTagModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Add Tag to {selectedFile?.name}</h3>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Enter tag name..."
              onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
            />
            <div className="current-tags">
              {selectedFile?.tags.map(tag => (
                <span key={tag} className="tag">
                  {tag}
                  <FaTimes
                    onClick={() => handleRemoveTag(selectedFile.id, tag)}
                    className="tag-remove"
                  />
                </span>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowTagModal(false)}>
                Close
              </button>
              <button className="btn-save" onClick={handleAddTag}>
                Add Tag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Organization Preview Modal */}
      {showOrganizeModal && organizationAnalysis && (
        <div className="modal-overlay" onClick={() => setShowOrganizeModal(false)}>
          <div className="modal-content organize-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Auto-Organization Preview</h3>

            <div className="organize-summary">
              <p><strong>Total Files:</strong> {organizationAnalysis.totalFiles}</p>
              <p><strong>Files to Organize:</strong> {organizationAnalysis.proposedChanges?.length || 0}</p>
              <p><strong>Categories Found:</strong></p>
              <ul className="category-list">
                {Object.keys(organizationAnalysis.categories || {}).length > 0 ? (
                  Object.entries(organizationAnalysis.categories).map(([category, data]) => (
                    <li key={category}>
                      <strong>{category.charAt(0).toUpperCase() + category.slice(1)}:</strong> {data.count} files
                      <span className="years-badge">Years: {data.years.join(', ')}</span>
                    </li>
                  ))
                ) : (
                  <li>No categories detected (all files may already be organized)</li>
                )}
              </ul>
            </div>

            <div className="organize-preview">
              <h4>Proposed Changes (showing first 10):</h4>
              <div className="changes-list">
                {organizationAnalysis.proposedChanges && organizationAnalysis.proposedChanges.length > 0 ? (
                  <>
                    {organizationAnalysis.proposedChanges.slice(0, 10).map((change, idx) => (
                      <div key={idx} className="change-item">
                        <div className="change-from">
                          <strong>From:</strong> {change.originalName}
                        </div>
                        <div className="change-arrow">→</div>
                        <div className="change-to">
                          <strong>To:</strong> {change.newRelativePath}
                        </div>
                      </div>
                    ))}
                    {organizationAnalysis.proposedChanges.length > 10 && (
                      <p className="more-changes">
                        ...and {organizationAnalysis.proposedChanges.length - 10} more files
                      </p>
                    )}
                  </>
                ) : (
                  <p style={{textAlign: 'center', color: '#64748b', padding: '2rem'}}>
                    No files need to be organized. All files are already in the correct structure!
                  </p>
                )}
              </div>
            </div>

            <div className="organize-warning">
              <strong>⚠️ Warning:</strong> This will physically move files on your disk.
              Make sure you have a backup if needed.
            </div>

            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setShowOrganizeModal(false)}
                disabled={isOrganizing}
              >
                Cancel
              </button>
              <button
                className="btn-save"
                onClick={handleConfirmOrganization}
                disabled={isOrganizing}
              >
                {isOrganizing ? 'Organizing...' : 'Confirm & Organize'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Folder Tree View Component
function FolderTreeView({ files, onOpenFile, onDeleteFile }) {
  const [expandedFolders, setExpandedFolders] = useState(new Set(['root']));

  // Build hierarchical tree structure
  const buildHierarchicalTree = () => {
    if (files.length === 0) return { name: 'root', children: {}, files: [], path: '' };

    // Find common root path to skip
    const allPaths = files.map(f => f.path.split('\\').filter(Boolean));
    let commonPathLength = 0;

    if (allPaths.length > 0) {
      const firstPath = allPaths[0];
      for (let i = 0; i < firstPath.length - 1; i++) {
        const segment = firstPath[i];
        if (allPaths.every(path => path[i] === segment)) {
          commonPathLength = i + 1;
        } else {
          break;
        }
      }
    }

    const root = { name: 'root', children: {}, files: [], path: '' };

    files.forEach(file => {
      const pathParts = file.path.split('\\').filter(Boolean);
      // Skip common root path
      const relevantParts = pathParts.slice(commonPathLength);
      let currentLevel = root;

      // Build folder hierarchy from relevant parts
      relevantParts.slice(0, -1).forEach((folderName, index) => {
        if (!currentLevel.children[folderName]) {
          currentLevel.children[folderName] = {
            name: folderName,
            children: {},
            files: [],
            path: relevantParts.slice(0, index + 1).join('\\')
          };
        }
        currentLevel = currentLevel.children[folderName];
      });

      // Add file to the deepest folder
      currentLevel.files.push(file);
    });

    return root;
  };

  const toggleFolder = (path) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const getFileIcon = (type) => {
    const ext = type?.toLowerCase();
    if (ext === '.pdf') return <FaFilePdf className="file-icon-color pdf" />;
    if (['.doc', '.docx'].includes(ext)) return <FaFileWord className="file-icon-color word" />;
    if (['.xls', '.xlsx'].includes(ext)) return <FaFileExcel className="file-icon-color excel" />;
    if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp', '.ico', '.tiff', '.tif'].includes(ext)) {
      return <FaFileImage className="file-icon-color image" />;
    }
    if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(ext)) {
      return <FaFileArchive className="file-icon-color archive" />;
    }
    if (['.mp4', '.avi', '.mkv', '.mov'].includes(ext)) {
      return <FaFileVideo className="file-icon-color video" />;
    }
    if (['.mp3', '.wav', '.flac'].includes(ext)) {
      return <FaFileAudio className="file-icon-color audio" />;
    }
    if (['.txt', '.md', '.log', '.csv'].includes(ext)) {
      return <FaFileAlt className="file-icon-color text" />;
    }
    if (['.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.json'].includes(ext)) {
      return <FaFileCode className="file-icon-color code" />;
    }
    return <FaFile className="file-icon-color" />;
  };

  const renderFolder = (folder, depth = 0) => {
    const folderKey = folder.path || 'root';
    const isExpanded = expandedFolders.has(folderKey);
    const hasChildren = Object.keys(folder.children).length > 0;
    const totalFiles = folder.files.length;

    return (
      <div key={folderKey} className="tree-node">
        {folder.name !== 'root' && (
          <div
            className="tree-folder-row"
            style={{ paddingLeft: `${depth * 1.5}rem` }}
            onClick={() => toggleFolder(folderKey)}
          >
            <div className="tree-folder-content">
              {hasChildren ? (
                isExpanded ? <FaChevronDown className="chevron" /> : <FaChevronRight className="chevron" />
              ) : (
                <span className="chevron-spacer"></span>
              )}
              {isExpanded ? (
                <FaFolderOpen className="folder-icon open" />
              ) : (
                <FaFolder className="folder-icon" />
              )}
              <span className="folder-label">{folder.name}</span>
              {totalFiles > 0 && <span className="badge">{totalFiles}</span>}
            </div>
          </div>
        )}

        {isExpanded && (
          <>
            {/* Render child folders */}
            {Object.values(folder.children)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map(childFolder => renderFolder(childFolder, depth + 1))}

            {/* Render files */}
            {folder.files.map(file => (
              <div
                key={file.id}
                className="tree-file-row"
                style={{ paddingLeft: `${(depth + 1) * 1.5 + 0.5}rem` }}
              >
                <div className="tree-file-content" onClick={() => onOpenFile(file)}>
                  {getFileIcon(file.type)}
                  <span className="file-label">{file.name}</span>
                </div>
                <button
                  className="tree-file-action"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFile(file.id);
                  }}
                  title="Delete"
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    );
  };

  const tree = buildHierarchicalTree();

  return (
    <div className="tree-container-new">
      {renderFolder(tree)}
    </div>
  );
}

export default FileManager;
