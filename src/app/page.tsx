"use client";

import { useEffect, useMemo, useState } from "react";

type ClassInfo = Record<string, string>;

type ApiSheetsList = { classes: string[] };
type ApiSheetsDetail = {
  classInfo: ClassInfo;
  headers: string[];
  students: Record<string, string>[];
};

export default function Page() {
  const [classes, setClasses] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [loadingList, setLoadingList] = useState<boolean>(true);

  const [detail, setDetail] = useState<ApiSheetsDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [sending, setSending] = useState<boolean>(false);
  const [sendMsg, setSendMsg] = useState<string>("");

  // load daftar kelas saat pertama kali
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingList(true);
      setError("");
      try {
        const res = await fetch("/api/sheets", { cache: "no-store" });
        if (!res.ok) throw new Error(`Failed: ${res.status}`);
        const data: ApiSheetsList = await res.json();
        if (!cancelled) {
          setClasses(data.classes || []);
          // auto pilih kelas pertama (opsional) - DISABLED
          // if (data.classes?.length && !selected) {
          //   setSelected(data.classes[0]);
          // }
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Gagal memuat daftar kelas");
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // load detail saat kelas dipilih
  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingDetail(true);
      setError("");
      try {
        const res = await fetch(`/api/sheets?name=${encodeURIComponent(selected)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Failed: ${res.status}`);
        const data: ApiSheetsDetail = await res.json();
        if (!cancelled) {
          setDetail(data);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Gagal memuat data kelas");
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const classInfoRows = useMemo(() => {
    if (!detail?.classInfo) return [];
    return Object.entries(detail.classInfo);
  }, [detail]);

  async function handleSendReminder() {
    if (!selected || !detail) return;
    setSending(true);
    setSendMsg("");
    setError("");
    try {
      const res = await fetch("/api/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: selected,
          classInfo: detail.classInfo,
          students: detail.students,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Webhook error (${res.status})`);
      }
      setSendMsg("Reminder terkirim.");
    } catch (e: any) {
      setError(e?.message || "Gagal mengirim reminder");
    } finally {
      setSending(false);
      // auto hilangkan pesan sukses setelah beberapa detik (optional)
      setTimeout(() => setSendMsg(""), 3000);
    }
  }

  return (
    <>
      <link 
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" 
        rel="stylesheet" 
      />
      <link 
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" 
        rel="stylesheet" 
      />
      <style>{`
        :root {
          --primary-blue: #3b82f6;
          --primary-blue-hover: #2563eb;
          --primary-blue-light: #60a5fa;
          --golden-yellow: #f59e0b;
          --golden-yellow-light: #fbbf24;
          --golden-yellow-dark: #d97706;
          --white: #ffffff;
          --light-gray: #f8fafc;
          --border-color: #e2e8f0;
          --glass-bg: rgba(255, 255, 255, 0.25);
          --shadow-light: rgba(59, 130, 246, 0.1);
          --shadow-medium: rgba(59, 130, 246, 0.2);
        }

        body {
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 30%, #fef3c7 100%);
          font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          min-height: 100vh;
          position: relative;
        }

        body::before {
          content: '';
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: 
            radial-gradient(circle at 20% 80%, rgba(59, 130, 246, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 40% 40%, rgba(59, 130, 246, 0.05) 0%, transparent 50%);
          z-index: -1;
          animation: float 20s ease-in-out infinite;
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(1deg); }
        }

        .gradient-bg {
          background: var(--primary-blue);
          position: relative;
          overflow: hidden;
        }

        .gradient-bg::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(135deg, transparent 0%, rgba(255, 255, 255, 0.1) 50%, transparent 100%);
          animation: shimmer 3s ease-in-out infinite;
        }

        @keyframes shimmer {
          0%, 100% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
        }

        .golden-gradient {
          background: linear-gradient(135deg, var(--golden-yellow) 0%, var(--golden-yellow-light) 100%);
        }

        .card-modern {
          border: none;
          border-radius: 24px;
          box-shadow: 
            0 20px 40px rgba(59, 130, 246, 0.08),
            0 0 0 1px rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(20px);
          background: rgba(255, 255, 255, 0.8);
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          overflow: hidden;
        }

        .card-modern::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, var(--primary-blue), var(--golden-yellow));
          opacity: 0;
          transition: opacity 0.4s ease;
        }

        .card-modern:hover {
          transform: translateY(-8px) scale(1.02);
          box-shadow: 
            0 32px 64px rgba(59, 130, 246, 0.15),
            0 0 0 1px rgba(255, 255, 255, 0.3);
          background: rgba(255, 255, 255, 0.9);
        }

        .card-modern:hover::before {
          opacity: 1;
        }

        .btn-modern {
          border-radius: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding: 12px 24px;
          border: none;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }

        .btn-modern::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
          transition: left 0.5s ease;
        }

        .btn-modern:hover::before {
          left: 100%;
        }

        .btn-golden {
          background: linear-gradient(45deg, var(--golden-yellow), var(--golden-yellow-light));
          color: white;
        }

        .btn-golden:hover {
          background: linear-gradient(45deg, var(--golden-yellow-dark), var(--golden-yellow));
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(245, 158, 11, 0.3);
        }

        .form-control-modern {
          border-radius: 16px;
          border: 2px solid var(--border-color);
          padding: 16px 20px;
          font-size: 16px;
          font-weight: 500;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          background: rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(10px);
        }

        .form-control-modern:focus {
          border-color: var(--primary-blue);
          box-shadow: 
            0 0 0 4px rgba(59, 130, 246, 0.1),
            0 8px 25px rgba(59, 130, 246, 0.15);
          background: white;
          transform: translateY(-2px);
        }

        .table-modern {
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.08);
          background: white;
        }

        .table-modern thead {
          background: var(--primary-blue);
          color: white;
          position: relative;
        }

        .table-modern thead::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--golden-yellow), transparent);
        }

        .table-modern th {
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          font-size: 13px;
          padding: 16px 20px;
          border: none;
        }

        .table-modern td {
          padding: 16px 20px;
          border-bottom: 1px solid #f1f5f9;
          vertical-align: middle;
        }

        .table-modern tbody tr:hover {
          background-color: rgba(59, 130, 246, 0.05);
          transform: scale(1.005);
          transition: all 0.2s ease;
        }

        .alert-modern {
          border-radius: 12px;
          border: none;
          padding: 16px 20px;
          font-weight: 500;
        }

        .hero-section {
          background: var(--primary-blue);
          color: white;
          padding: 60px 0;
          margin-bottom: 50px;
          border-radius: 0 0 40px 40px;
          position: relative;
          overflow: hidden;
        }

        .hero-section::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: 
            radial-gradient(circle at 30% 70%, rgba(245, 158, 11, 0.2) 0%, transparent 50%),
            radial-gradient(circle at 70% 30%, rgba(255, 255, 255, 0.1) 0%, transparent 50%);
          animation: heroFloat 15s ease-in-out infinite;
        }

        @keyframes heroFloat {
          0%, 100% { transform: scale(1) rotate(0deg); }
          50% { transform: scale(1.1) rotate(2deg); }
        }

        .loading-spinner {
          display: inline-block;
          width: 20px;
          height: 20px;
          border: 3px solid #f3f3f3;
          border-top: 3px solid var(--primary-blue);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .icon-box {
          width: 50px;
          height: 50px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 15px;
          background: linear-gradient(135deg, var(--golden-yellow), var(--golden-yellow-light));
          color: white;
          font-size: 20px;
        }

        .stats-card {
          text-align: center;
          padding: 20px;
          position: relative;
        }

        .floating-shapes {
          position: absolute;
          width: 100%;
          height: 100%;
          overflow: hidden;
          pointer-events: none;
        }

        .floating-shapes::before,
        .floating-shapes::after {
          content: '';
          position: absolute;
          width: 200px;
          height: 200px;
          border-radius: 50%;
          opacity: 0.1;
          animation: float 20s infinite ease-in-out;
        }

        .floating-shapes::before {
          background: var(--golden-yellow);
          top: 10%;
          left: 10%;
          animation-delay: 0s;
        }

        .floating-shapes::after {
          background: var(--primary-blue);
          bottom: 10%;
          right: 10%;
          animation-delay: 10s;
        }

        .glass-effect {
          background: rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .btn-modern:hover {
          background: linear-gradient(45deg, var(--golden-yellow-dark), var(--golden-yellow));
          transform: translateY(-4px) scale(1.05);
          box-shadow: 
            0 15px 35px rgba(245, 158, 11, 0.4),
            0 5px 15px rgba(245, 158, 11, 0.2);
        }

        .pulse-ring {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 100px;
          height: 100px;
          border: 2px solid var(--primary-blue);
          border-radius: 50%;
          animation: pulse 2s infinite;
          opacity: 0;
        }

        @keyframes pulse {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(0.5);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(2);
          }
        }
      `}</style>

      <div className="floating-shapes"></div>
      
      <div className="hero-section">
        <div className="container position-relative">
          <div className="row align-items-center">
            <div className="col-lg-8">
              <div className="d-flex align-items-center mb-4">
                <div className="icon-box me-4 position-relative">
                  <div className="pulse-ring"></div>
                  <i className="fas fa-graduation-cap"></i>
                </div>
                <div>
                  <h1 className="display-4 fw-bold mb-2">
                    Viewer Kelas
                  </h1>
                  <p className="lead mb-0 opacity-90">
                    Kelola dan pantau informasi kelas dengan mudah dan efisien
                  </p>
                </div>
              </div>
            </div>
            <div className="col-lg-4 text-end">
              <div className="stats-card glass-effect rounded-4">
                <div className="icon-box mx-auto position-relative">
                  <i className="fas fa-users"></i>
                </div>
                <h4 className="fw-bold">{classes.length}</h4>
                <p className="mb-0 opacity-90">Total Kelas</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container pb-5">
        {/* Controls Section */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="card card-modern">
              <div className="card-body p-4">
                <h5 className="card-title mb-4 text-primary">
                  <i className="fas fa-cog me-2"></i>
                  Kontrol Panel
                </h5>
                <div className="row g-3 align-items-end">
                  <div className="col-lg-6">
                    <label className="form-label fw-semibold text-muted">
                      <i className="fas fa-list-alt me-2"></i>
                      Pilih Kelas
                    </label>
                    {loadingList ? (
                      <div className="form-control form-control-modern d-flex align-items-center">
                        <div className="loading-spinner me-2"></div>
                        Memuat kelas…
                      </div>
                    ) : (
                      <select
                        value={selected}
                        onChange={(e) => setSelected(e.target.value)}
                        className="form-select form-control-modern"
                      >
                        <option value="">-- Pilih Kelas Terlebih Dahulu --</option>
                        {classes.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="col-lg-6">
                    <button
                      onClick={handleSendReminder}
                      disabled={!selected || !detail || sending}
                      className={`btn btn-modern btn-golden w-100 ${
                        sending || !detail ? 'disabled' : ''
                      }`}
                    >
                      {sending ? (
                        <>
                          <div className="loading-spinner me-2"></div>
                          Mengirim...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-paper-plane me-2"></i>
                          Kirim Reminder
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alert Messages */}
        {error && (
          <div className="alert alert-danger alert-modern mb-4">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}
        {sendMsg && (
          <div className="alert alert-success alert-modern mb-4">
            <i className="fas fa-check-circle me-2"></i>
            {sendMsg}
          </div>
        )}

        <div className="row g-4">
          {/* Class Information Section */}
          <div className="col-lg-4">
            <div className="card card-modern h-100">
              <div className="card-header gradient-bg text-white p-4">
                <h5 className="card-title mb-0">
                  <i className="fas fa-info-circle me-2"></i>
                  Informasi Kelas
                </h5>
              </div>
              <div className="card-body p-4">
                {loadingDetail ? (
                  <div className="text-center py-4">
                    <div className="loading-spinner mb-3"></div>
                    <p className="text-muted mb-0">Memuat data...</p>
                  </div>
                ) : classInfoRows.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="fas fa-folder-open text-muted" style={{ fontSize: '3rem' }}></i>
                    <p className="text-muted mt-3 mb-0">Tidak ada data kelas</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-modern mb-0">
                      <tbody>
                        {classInfoRows.map(([k, v]) => (
                          <tr key={k}>
                            <td className="fw-semibold text-primary" style={{ width: '40%' }}>
                              {k}
                            </td>
                            <td>{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Students Section */}
          <div className="col-lg-8">
            <div className="card card-modern h-100">
              <div className="card-header gradient-bg text-white p-4">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="card-title mb-0">
                    <i className="fas fa-users me-2"></i>
                    Daftar Siswa
                  </h5>
                  {detail && detail.students.filter(student => 
                    detail.headers.some(header => student[header] && student[header].toString().trim() !== '')
                  ).length > 0 && (
                    <span className="badge golden-gradient fs-6">
                      {detail.students.filter(student => 
                        detail.headers.some(header => student[header] && student[header].toString().trim() !== '')
                      ).length} siswa
                    </span>
                  )}
                </div>
              </div>
              <div className="card-body p-0">
                {loadingDetail ? (
                  <div className="text-center py-5">
                    <div className="loading-spinner mb-3"></div>
                    <p className="text-muted mb-0">Memuat data siswa...</p>
                  </div>
                ) : !detail || detail.students.filter(student => 
                    detail.headers.some(header => student[header] && student[header].toString().trim() !== '')
                  ).length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-user-slash text-muted" style={{ fontSize: '3rem' }}></i>
                    <p className="text-muted mt-3 mb-0">Tidak ada data siswa</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-modern mb-0">
                      <thead>
                        <tr>
                          {detail.headers.map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {detail.students
                          .filter(student => 
                            detail.headers.some(header => student[header] && student[header].toString().trim() !== '')
                          )
                          .map((s, idx) => (
                          <tr key={idx}>
                            {detail.headers.map((h) => (
                              <td key={h}>{s[h] || "-"}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}