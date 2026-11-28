// src/components/MyDataModal.jsx
import React, { useState, useEffect } from 'react';

function MyDataModal({
  consent,
  aliasId,
  localMemory,
  onToggleLayer2,
  onHardDeleteAll,
  onClose
}) {
  const [serverHistory, setServerHistory] = useState([]);
  const [loadingServer, setLoadingServer] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const fetchAliasHistory = async () => {
      if (!aliasId) return;
      setLoadingServer(true);
      try {
        const res = await fetch(`/api/history/${encodeURIComponent(aliasId)}`);
        if (res.ok) {
          const data = await res.json();
          setServerHistory(data.records || []);
        }
      } catch (err) {
        console.error('Lỗi tải lịch sử bí danh:', err);
      } finally {
        setLoadingServer(false);
      }
    };
    fetchAliasHistory();
  }, [aliasId]);

  const handleWithdrawConsent = async () => {
    onToggleLayer2(false);
    setStatusMsg('✅ Đã rút đồng ý Lớp 2. Hệ thống đã ngừng đồng bộ dữ liệu lên máy chủ.');
  };

  const handleConfirmHardDelete = async () => {
    await onHardDeleteAll();
    setServerHistory([]);
    setStatusMsg('🗑️ Đã xóa cứng toàn bộ dữ liệu trên thiết bị [4] và Kho lịch sử máy chủ [7]!');
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.6)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-app)',
          color: 'var(--text-main)',
          borderRadius: '22px',
          padding: '26px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
          border: '1px solid rgba(150,150,150,0.25)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0 }}>🛡️ Dữ liệu của tôi (Quyền Xem, Xóa &amp; Rút đồng ý)</h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Mã bí danh phiên: <strong>{aliasId || 'Chưa cấp (Lớp 2 đang tắt)'}</strong>
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: 'var(--text-main)' }}
          >
            ✕
          </button>
        </div>

        {statusMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid #10b981',
              color: '#10b981',
              fontWeight: '600',
              fontSize: '0.88rem',
              marginBottom: '16px'
            }}
          >
            {statusMsg}
          </div>
        )}

        {/* 1. QUẢN LÝ ĐỒNG Ý LỚP 2 [1] */}
        <div
          style={{
            padding: '15px',
            borderRadius: '14px',
            background: 'rgba(148, 163, 184, 0.08)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div>
            <strong>Trạng thái Đồng ý Lớp 2: </strong>
            <span style={{ color: consent?.layer2Enabled ? '#10b981' : '#f59e0b', fontWeight: '700' }}>
              {consent?.layer2Enabled ? 'Đang bật (Lưu lịch sử bí danh)' : 'Đang tắt (Chỉ chạy trong phiên)'}
            </span>
          </div>
          {consent?.layer2Enabled ? (
            <button
              type="button"
              onClick={handleWithdrawConsent}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: '1.5px solid #f59e0b',
                background: 'rgba(245, 158, 11, 0.12)',
                color: '#d97706',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Rút đồng ý ngay lập tức
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onToggleLayer2(true);
                setStatusMsg('✅ Đã bật lại quyền lưu lịch sử bí danh Lớp 2.');
              }}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: 'none',
                background: 'var(--primary)',
                color: '#fff',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Bật đồng ý Lớp 2
            </button>
          )}
        </div>

        {/* 2. BỘ NHỚ CỤC BỘ TRÊN THIẾT BỊ [4] */}
        <div
          style={{
            padding: '15px',
            borderRadius: '14px',
            background: 'rgba(79, 70, 229, 0.06)',
            border: '1px solid rgba(79, 70, 229, 0.22)',
            marginBottom: '16px'
          }}
        >
          <h4 style={{ margin: '0 0 8px 0', fontSize: '0.98rem' }}>
            📱 Bộ nhớ cục bộ trên thiết bị [4]
          </h4>
          {localMemory ? (
            <div style={{ fontSize: '0.88rem', lineHeight: '1.6' }}>
              <div>• <strong>Mức nguy cơ gần nhất:</strong> {localMemory.risk_level} ({localMemory.total_score}/60 điểm SAS-SV)</div>
              <div>• <strong>Khuyến nghị gần nhất:</strong> {localMemory.latest_advice_summary || 'Chưa tạo khuyến nghị'}</div>
              <div>• <strong>Số lần tái tạo lời khuyên:</strong> {localMemory.regen_count || 0} lần</div>
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Bộ nhớ cục bộ trên thiết bị hiện đang trống.
            </p>
          )}
        </div>

        {/* 3. KHO LỊCH SỬ BÍ DANH TRÊN MÁY CHỦ [7] */}
        <div
          style={{
            padding: '15px',
            borderRadius: '14px',
            background: 'rgba(148, 163, 184, 0.08)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            marginBottom: '18px'
          }}
        >
          <h4 style={{ margin: '0 0 8px 0', fontSize: '0.98rem' }}>
            ☁️ Kho lịch sử bí danh trên Supabase [7] ({serverHistory.length} bản tóm tắt)
          </h4>
          {loadingServer ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Đang tải dữ liệu...</p>
          ) : serverHistory.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Không có bản ghi nào trên máy chủ (do Lớp 2 đang tắt hoặc đã được xóa).
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {serverHistory.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'var(--panel-bg)',
                    border: '1px solid rgba(150,150,150,0.2)',
                    fontSize: '0.85rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>Mức nguy cơ: {item.risk_level}</strong>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Tự xóa ngày: {String(item.expires_at || '').slice(0, 10)}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                    Yếu tố chính: {item.primary_factor}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. NÚT XÓA CỨNG TOÀN BỘ DỮ LIỆU [4] & [7] */}
        <div
          style={{
            padding: '16px',
            borderRadius: '14px',
            border: '1.5px solid #ef4444',
            background: 'rgba(239, 68, 68, 0.08)'
          }}
        >
          <strong style={{ color: '#ef4444', fontSize: '0.95rem' }}>
            ⚠️ Quyền xóa cứng dữ liệu (Hard Delete)
          </strong>
          <p style={{ margin: '6px 0 12px 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Xóa vĩnh viễn toàn bộ dữ liệu trong Bộ nhớ cục bộ [4] và chạy lệnh DELETE trực tiếp trên Kho lịch sử Supabase [7]. Không thể hoàn tác.
          </p>
          <button
            type="button"
            onClick={handleConfirmHardDelete}
            style={{
              width: '100%',
              padding: '11px',
              borderRadius: '10px',
              border: 'none',
              background: '#ef4444',
              color: '#fff',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            🗑️ Xóa toàn bộ dữ liệu của tôi (Thiết bị &amp; Máy chủ)
          </button>
        </div>
      </div>
    </div>
  );
}

export default MyDataModal;