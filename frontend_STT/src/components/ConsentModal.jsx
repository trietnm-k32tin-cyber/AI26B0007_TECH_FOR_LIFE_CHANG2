// src/components/ConsentModal.jsx
import React, { useState } from 'react';

function ConsentModal({ initialConsent, onConfirm }) {
  const [layer2Enabled, setLayer2Enabled] = useState(
    Boolean(initialConsent?.layer2Enabled)
  );
  const [grade, setGrade] = useState(initialConsent?.grade || '11');

  const handleProceed = () => {
    onConfirm({
      layer1Accepted: true,
      layer2Enabled,
      grade
    });
  };

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '10px 0' }}>
      <h3 className="section-title" style={{ textAlign: 'center', marginBottom: '8px' }}>
        🔒 Biểu mẫu Đồng ý Hai Lớp &amp; Bảo mật Biên
      </h3>
      <p
        style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.9rem',
          marginBottom: '20px',
          lineHeight: '1.5'
        }}
      >
        Hệ thống <strong>không thu thập họ tên, lớp cụ thể hay mã học sinh</strong>, và không dùng kết quả để đánh giá hay kỷ luật cá nhân.
      </p>

      {/* LỚP 1: BẮT BUỘC TRONG PHIÊN */}
      <div
        style={{
          padding: '15px',
          borderRadius: '14px',
          border: '1.5px solid #10b981',
          background: 'rgba(16, 185, 129, 0.08)',
          marginBottom: '14px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '0.98rem' }}>Lớp 1: Xử lý cục bộ trong phiên</strong>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: '700',
              padding: '3px 10px',
              borderRadius: '999px',
              background: '#10b981',
              color: '#fff'
            }}
          >
            Bắt buộc
          </span>
        </div>
        <p style={{ margin: '8px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
          Mô hình SAS-SV chạy ngay trên thiết bị của em; tin nhắn tự động che tên, SĐT, trường trước khi tư vấn và tự xóa khi đóng trang.
        </p>
      </div>

      {/* LỚP 2: MẶC ĐỊNH TẮT (OPT-IN) */}
      <div
        style={{
          padding: '15px',
          borderRadius: '14px',
          border: `1.5px solid ${layer2Enabled ? '#4f46e5' : 'rgba(148,163,184,0.35)'}`,
          background: layer2Enabled ? 'rgba(79, 70, 229, 0.08)' : 'rgba(148,163,184,0.06)',
          marginBottom: '18px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div>
            <strong style={{ fontSize: '0.98rem' }}>
              Lớp 2: Lưu lịch sử bí danh &amp; Đóng góp phản hồi ẩn danh
            </strong>
            <span
              style={{
                marginLeft: '8px',
                fontSize: '0.73rem',
                fontWeight: '700',
                padding: '2px 8px',
                borderRadius: '999px',
                background: layer2Enabled ? '#4f46e5' : '#64748b',
                color: '#fff'
              }}
            >
              {layer2Enabled ? 'Đang bật' : 'Mặc định tắt'}
            </span>
          </div>

          <input
            type="checkbox"
            checked={layer2Enabled}
            onChange={(e) => setLayer2Enabled(e.target.checked)}
            style={{ width: '22px', height: '22px', cursor: 'pointer', accentColor: '#4f46e5' }}
            aria-label="Bật hoặc tắt đồng ý Lớp 2"
          />
        </div>
        <p style={{ margin: '8px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
          Khi bật: lưu bản tóm tắt tiến độ dưới mã bí danh (tự xóa sau 30 ngày) và gửi đánh giá hữu ích (không kèm mã học sinh) để cải thiện kho tri thức.
        </p>
      </div>

      {/* CHỌN CẤP KHỐI (PHỤC VỤ THỐNG KÊ NGƯỠNG K) */}
      <div className="form-group" style={{ marginBottom: '20px' }}>
        <label style={{ fontSize: '0.9rem' }}>Chọn cấp khối của em (chỉ dùng cho thống kê ẩn danh cấp khối):</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {['10', '11', '12'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              style={{
                padding: '10px',
                borderRadius: '10px',
                border: grade === g ? '2px solid var(--primary)' : '1px solid rgba(150,150,150,0.3)',
                background: grade === g ? 'rgba(79, 70, 229, 0.12)' : 'transparent',
                color: 'var(--text-main)',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Khối {g}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn-primary" onClick={handleProceed}>
        Tiếp tục đánh giá SAS-SV cục bộ 🚀
      </button>
    </div>
  );
}

export default ConsentModal;