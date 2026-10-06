import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../../config/api';
import { 
  X, 
  Upload, 
  FileText, 
  Briefcase, 
  Check, 
  RefreshCw, 
  Trash2, 
  AlertCircle,
  Loader2,
  FileCheck
} from 'lucide-react';
import { INITIAL_JOB_DESCRIPTION } from '../../sampleData/initialResumeData';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const InputDrawer = ({
  isOpen,
  onClose,
  jobDescription,
  onSaveJobDescription,
  onParsedResume,
  onLoadSample,
  onNotify
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const [activeTab, setActiveTab] = useState('jd'); // 'jd' | 'resume'
  const [jdText, setJdText] = useState(jobDescription);
  const [resumeText, setResumeText] = useState('');
  
  // File upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const validateFile = (file) => {
    if (!file) return 'No file chosen.';
    if (file.size === 0) return 'The chosen file is empty.';
    if (file.size > MAX_FILE_SIZE_BYTES) return 'File exceeds the 5 MB limit. Please select a smaller resume file.';
    
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      return 'Unsupported file format. Please upload a PDF (.pdf), Word (.docx), or plain text (.txt) file.';
    }
    return null;
  };

  const handleFileSelect = (file) => {
    setErrorMessage('');
    const validationError = validateFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setSelectedFile(file);
    setResumeText('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setErrorMessage('');
  };

  const handleTriggerParse = async () => {
    setErrorMessage('');

    if (!selectedFile && (!resumeText || !resumeText.trim())) {
      setErrorMessage('Please upload a resume file or paste resume text before parsing.');
      return;
    }

    setIsParsing(true);

    try {
      let response;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('resumeFile', selectedFile);
        response = await fetch(buildApiUrl('/api/resume/parse'), {
          method: 'POST',
          body: formData
        });
      } else {
        response = await fetch(buildApiUrl('/api/resume/parse'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawText: resumeText.trim() })
        });
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        const friendlyMessage = result.message || 'Unable to parse this resume. Please check the file or paste your resume text directly.';
        setErrorMessage(friendlyMessage);
        onNotify(friendlyMessage, 'error');
        return;
      }

      // Update JD if changed
      if (jdText && jdText !== jobDescription) {
        onSaveJobDescription(jdText);
      }

      onNotify('Resume parsed successfully! Review the structure below.', 'success');
      onParsedResume(result.data);
      onClose();
    } catch (_err) {
      const fallbackMsg = 'Network or server connection issue while parsing. Please try again.';
      setErrorMessage(fallbackMsg);
      onNotify(fallbackMsg, 'error');
    } finally {
      setIsParsing(false);
    }
  };

  const handleSaveJdOnly = () => {
    onSaveJobDescription(jdText);
    onNotify('Job description updated successfully.', 'success');
    onClose();
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end animate-fade-in">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Job & Resume Inputs</h3>
            <p className="text-xs text-slate-500">
              Provide target job description and your source resume (PDF, DOCX, or text).
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 px-4 pt-2 gap-4 bg-white text-xs font-medium">
          <button
            onClick={() => setActiveTab('jd')}
            className={`pb-2.5 flex items-center gap-2 border-b-2 transition ${
              activeTab === 'jd'
                ? 'border-blue-600 text-blue-600 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Job Description</span>
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`pb-2.5 flex items-center gap-2 border-b-2 transition ${
              activeTab === 'resume'
                ? 'border-blue-600 text-blue-600 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Resume Source</span>
            {selectedFile && (
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            )}
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {/* Validation Alert */}
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {activeTab === 'jd' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Target Job Description Text
                </label>
                <button
                  onClick={() => setJdText(INITIAL_JOB_DESCRIPTION)}
                  className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Load Sample Job Post
                </button>
              </div>
              <textarea
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                rows={14}
                placeholder="Paste the target job description here..."
                className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-sans leading-relaxed"
              />
              <p className="text-[11px] text-slate-500">
                OFA extracts required skills, qualifications, and verbs from this description to tailor your resume.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File upload dropzone */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Option 1: Upload Resume File (PDF, DOCX, TXT)
                </label>

                {selectedFile ? (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                        <FileCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900 truncate max-w-xs">
                          {selectedFile.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatFileSize(selectedFile.size)} • {selectedFile.name.split('.').pop()?.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleRemoveFile}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div 
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-6 text-center transition ${
                      isDragging 
                        ? 'border-blue-500 bg-blue-50/50' 
                        : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
                    }`}
                  >
                    <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-medium text-slate-700">
                      Drag & drop your resume file here, or browse
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Supports PDF, DOCX, and TXT (Max: 5 MB)
                    </p>
                    <label className="mt-3 inline-block px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shadow-2xs">
                      <span>Browse Files</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileSelect(file);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Or paste resume text */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Option 2: Or Paste Resume Text Directly
                </label>
                <textarea
                  value={resumeText}
                  disabled={Boolean(selectedFile)}
                  onChange={(e) => setResumeText(e.target.value)}
                  rows={8}
                  placeholder={selectedFile ? 'File selected above. Remove file to paste text.' : 'Paste plain text resume content here...'}
                  className={`w-full text-xs p-3 rounded-lg border font-sans leading-relaxed transition ${
                    selectedFile 
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' 
                      : 'border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                <span className="font-semibold text-slate-800 block mb-1">Deterministic Parser Engine:</span>
                Your resume will be parsed into stable lines (NAME, CONTACT, SECTION_TITLE, SUBHEADING, BULLET, SKILL_ROW). You can review and edit all lines in the Structure Editor before proceeding.
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onLoadSample}
            disabled={isParsing}
            className="text-xs text-slate-600 hover:text-slate-800 font-medium disabled:opacity-50"
          >
            Reset Default Sample
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={isParsing}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition disabled:opacity-50"
            >
              Cancel
            </button>
            {activeTab === 'jd' ? (
              <button
                onClick={handleSaveJdOnly}
                disabled={isParsing}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-xs"
              >
                Save Job Description
              </button>
            ) : (
              <button
                onClick={handleTriggerParse}
                disabled={isParsing || (!selectedFile && !resumeText.trim())}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-xs flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Parsing Resume...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Parse & Check Structure</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
