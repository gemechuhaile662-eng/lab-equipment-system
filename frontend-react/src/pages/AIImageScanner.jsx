import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';

function formatConfidence(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0.0';
  const pct = num > 0 && num <= 1 ? num * 100 : num;
  return Math.min(100, Math.max(0, pct)).toFixed(1);
}

export default function AIImageScanner() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setError('');
  };

  const handleUpload = async () => {
    if (!image) return;
    setLoading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('image', image);

    try {
      // Do NOT set Content-Type manually: Axios detects FormData, generates the
      // multipart boundary automatically, and preserves the Authorization header.
      const { data } = await api.post('/ai/predict', formData);
      setResult(data);
    } catch (err) {
      const status = err.response?.status;
      const backendMessage =
        err.response?.data?.message ||
        err.message ||
        'AI classification server is unavailable or failed.';

      if (status === 401) {
        logout();
        setError(backendMessage);
        navigate('/', { replace: true, state: { authError: backendMessage } });
        return;
      }

      setError(backendMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(null);
    setPreview('');
    setResult(null);
    setError('');
  };

  const confidencePct = result ? formatConfidence(result.confidence) : '0.0';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">AI Image Scanner</h1>
        <p className="text-sm text-ink/60 mt-1">
          Upload an equipment or electronic component photo to classify it using the AI model.
        </p>
      </div>

      <div className="card space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink/60 mb-2">
            Select Image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="block w-full text-sm text-ink file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
          />
        </div>

        {preview && (
          <div className="rounded-xl border border-ink/10 bg-ink/5 p-3">
            <img
              src={preview}
              alt="Selected item preview"
              className="w-full h-64 object-contain rounded-lg bg-surface"
            />
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleUpload}
            disabled={!image || loading}
            className="btn-primary flex-1 py-2.5"
          >
            {loading ? 'Analyzing Image...' : 'Identify Item'}
          </button>
          {(image || result) && (
            <button type="button" onClick={handleReset} disabled={loading} className="btn-ghost">
              Clear
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-ink/25 bg-ink/5 px-4 py-3 text-sm font-medium text-ink">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="badge-primary uppercase tracking-wider">Prediction Result</span>
              <span className="text-xs font-semibold text-ink/70">Confidence: {confidencePct}%</span>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Predicted Class</p>
              <p className="text-2xl font-bold text-primary capitalize mt-0.5">
                {String(result.prediction || 'Unknown').replace(/[-_]/g, ' ')}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-ink/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${confidencePct}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
