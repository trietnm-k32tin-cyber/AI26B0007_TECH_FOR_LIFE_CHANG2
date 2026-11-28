// src/GeminiAdvice.jsx
import React, { useState, useEffect, useRef } from 'react';
import Chatbot from './Chatbot';
import { scrubPII } from './utils/piiFilter';

const DEFAULT_DISCLAIMER =
  'Kết quả của hệ thống chỉ mang tính sàng lọc và hỗ trợ giáo dục thói quen sử dụng điện thoại lành mạnh, không phải kết luận chẩn đoán y khoa hay điều trị tâm lý.';

const STAR_LABELS = {
  1: '1 sao — Chưa phù hợp với em',
  2: '2 sao — Ít hữu ích, còn chung chung',
  3: '3 sao — Tạm ổn, cần sát thực tế hơn',
  4: '4 sao — Khá hữu ích và dễ áp dụng',
  5: '5 sao — Rất hữu ích, đúng điều em cần'
};

const UNSUITABLE_REASONS = [
  {
    id: 'study_required',
    label: 'Em bắt buộc phải dùng máy để học/làm bài nhóm',
    constraint:
      'CẤM khuyên tắt điện thoại, cất máy sang phòng khác hay chặn toàn bộ thiết bị. BẮT BUỘC hướng dẫn cách tách biệt không gian học tập và mạng xã hội ngay trên cùng một điện thoại.'
  },
  {
    id: 'stress_boredom',
    label: 'Em lướt máy vì căng thẳng/buồn chán chứ không phải thói quen',
    constraint:
      'CẤM đưa ra mẹo quản lý thời gian hay đếm giờ dùng app. BẮT BUỘC gợi ý kỹ thuật điều hòa cảm xúc, giải tỏa căng thẳng học đường và hoạt động thay thế lành mạnh.'
  },
  {
    id: 'too_theoretical',
    label: 'Cách này hơi lý thuyết, khó làm theo ngay',
    constraint:
      'CẤM viết lý thuyết dài dòng hay lộ trình nhiều tuần. BẮT BUỘC đề xuất đúng 1 hành động vi mô (micro-habit) dễ làm ngay trong dưới 2 phút.'
  },
  {
    id: 'already_tried',
    label: 'Em đã thử cách này rồi nhưng không hiệu quả',
    constraint:
      'CẤM lặp lại hoặc biến tấu phương pháp trong lời khuyên trước đó. BẮT BUỘC đổi sang một hướng tiếp cận nhận thức - hành vi (CBT) hoàn toàn khác.'
  }
];

const renderFormattedText = (text) => {
  if (typeof text !== 'string') return text;
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const toParagraphs = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => (typeof item === 'string' ? item.split(/\n+/) : []))
      .map((p) => p.trim())
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }
  return [];
};

const generateOneTimeToken = () =>
  `ott_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

function GeminiAdvice({
  initialAdvice,
  localPrediction,
  consent,
  aliasId,
  surveyAnswers,
  onSaveLocalMemory,
  onRatingComplete,
  onBack
}) {
  const [advice, setAdvice] = useState(initialAdvice || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Trạng thái đánh giá sao bắt buộc
  const [selectedStars, setSelectedStars] = useState(0);
  const [hoveredStars, setHoveredStars] = useState(0);
  const [selectedReasonId, setSelectedReasonId] = useState(null);
  const [isRatingSubmitted, setIsRatingSubmitted] = useState(false);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingWarning, setRatingWarning] = useState('');
  const [regenCount, setRegenCount] = useState(0);
  const [branchNotice, setBranchNotice] = useState('');

  const ratingBoxRef = useRef(null);

  useEffect(() => {
    if (initialAdvice) {
      setAdvice(initialAdvice);
      setSelectedStars(0);
      setSelectedReasonId(null);
      setIsRatingSubmitted(false);
      setRatingWarning('');
      setBranchNotice('');
      onRatingComplete?.(false);

      onSaveLocalMemory?.({
        risk_level: localPrediction?.result,
        total_score: localPrediction?.total_score,
        latest_advice_summary: (
          initialAdvice.practical_goal ||
          initialAdvice.personalized_recommendations ||
          ''
        ).slice(0, 180),
        rag_chunk_id: initialAdvice.rag_chunk_id || 'REC_CBT_01',
        regen_count: 0
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAdvice]);

  // Gửi đánh giá sao ẩn danh về /api/feedback/anonymous
  const submitStarRatingToServer = async ({ stars, reasonLabel, ragChunkId, currentRegenCount }) => {
    const payload = {
      one_time_token: generateOneTimeToken(),
      grade_level: consent?.grade || '11',
      risk_level: localPrediction?.result || 'Trung bình',
      star_rating: stars,
      is_helpful: stars >= 4,
      reason_tag: reasonLabel || null,
      rag_chunk_id: ragChunkId || 'REC_CBT_01',
      regen_count: currentRegenCount
    };

    const res = await fetch('/api/feedback/anonymous', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || 'Không thể lưu đánh giá sao lúc này.');
    }
  };

  // Xác nhận gửi đánh giá sao bắt buộc
  const handleConfirmStarRating = async () => {
    if (selectedStars < 1 || selectedStars > 5) {
      setRatingWarning('Em vui lòng chọn từ 1 đến 5 sao trước khi gửi đánh giá nhé!');
      ratingBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const reasonObj = UNSUITABLE_REASONS.find((r) => r.id === selectedReasonId);
    setSubmittingRating(true);
    setRatingWarning('');

    try {
      await submitStarRatingToServer({
        stars: selectedStars,
        reasonLabel: selectedStars <= 3 ? reasonObj?.label || null : null,
        ragChunkId: advice?.rag_chunk_id || 'REC_CBT_01',
        currentRegenCount: regenCount
      });

      setIsRatingSubmitted(true);
      onRatingComplete?.(true);
      setBranchNotice(
        `Đã ghi nhận đánh giá ${selectedStars}/5 ⭐ ẩn danh vào hệ thống thống kê (không lưu mã học sinh).`
      );
    } catch (err) {
      setRatingWarning(err.message || 'Lỗi gửi đánh giá sao.');
    } finally {
      setSubmittingRating(false);
    }
  };

  // Tái tạo lời khuyên mới khi đánh giá 1-3 sao (Nhánh B)
  const handleRegenerateAdvice = async () => {
    const reasonObj =
      UNSUITABLE_REASONS.find((r) => r.id === selectedReasonId) || UNSUITABLE_REASONS[2];

    const nextRegenCount = regenCount + 1;
    setRegenCount(nextRegenCount);
    const currentChunkId = advice?.rag_chunk_id || 'REC_CBT_01';

    // Lưu đánh giá sao của lần hiện tại nếu chưa gửi
    if (!isRatingSubmitted && selectedStars >= 1) {
      submitStarRatingToServer({
        stars: selectedStars,
        reasonLabel: reasonObj.label,
        ragChunkId: currentChunkId,
        currentRegenCount: nextRegenCount
      }).catch((e) => console.error('Lỗi ghi nhận sao trước khi tái tạo:', e));
    }

    const previousAdviceText = scrubPII(
      `${advice?.personalized_recommendations || ''}\n${advice?.practical_goal || ''}`
    );

    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/gemini-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alias_id: consent?.layer2Enabled ? aliasId : null,
          consent_layer_2: Boolean(consent?.layer2Enabled),
          grade: consent?.grade || '11',
          hours: localPrediction?.hours || 0,
          result_level: localPrediction?.result || 'Trung bình',
          primary_factor: scrubPII(localPrediction?.primary_factor || ''),
          motive: scrubPII(localPrediction?.motive_label || ''),
          survey_data: {
            Tong: localPrediction?.total_score || 0,
            ...(surveyAnswers || {})
          },
          negative_constraint: scrubPII(reasonObj.constraint),
          rejected_reason_label: reasonObj.label,
          rejected_advice: previousAdviceText,
          excluded_chunk_ids: [currentChunkId]
        })
      });

      if (!res.ok) throw new Error('Không thể tái tạo lời khuyên mới.');
      const newAdvice = await res.json();
      setAdvice(newAdvice);
      setSelectedStars(0);
      setSelectedReasonId(null);
      setIsRatingSubmitted(false);
      setRatingWarning('');
      setBranchNotice('');
      onRatingComplete?.(false);

      onSaveLocalMemory?.({
        risk_level: localPrediction?.result,
        total_score: localPrediction?.total_score,
        latest_advice_summary: (
          newAdvice.practical_goal ||
          newAdvice.personalized_recommendations ||
          ''
        ).slice(0, 180),
        rag_chunk_id: newAdvice.rag_chunk_id || 'REC_CBT_02',
        regen_count: nextRegenCount
      });
    } catch (err) {
      setError(err.message || 'Lỗi tái tạo lời khuyên.');
    } finally {
      setLoading(false);
    }
  };

  // Chặn nút Quay lại nếu chưa hoàn tất đánh giá sao bắt buộc
  const handleAttemptBack = () => {
    if (advice && !isRatingSubmitted) {
      setRatingWarning('⚠️ Em bắt buộc phải đánh giá sao (1–5 ⭐) cho lời khuyên trước khi rời trang nhé!');
      ratingBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onBack?.();
  };

  const behaviorParagraphs = toParagraphs(advice?.behavior_observation);
  const screeningParagraphs = toParagraphs(advice?.screening_explanation);
  const recommendationParagraphs = toParagraphs(advice?.personalized_recommendations);
  const goalParagraphs = toParagraphs(advice?.practical_goal);
  const encouragementParagraphs = toParagraphs(advice?.encouragement_message);
  const activeStarPreview = hoveredStars || selectedStars;

  return (
    <div style={{ width: '100%', maxWidth: '850px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <button className="back-button" onClick={handleAttemptBack}>
          ← Quay lại kết quả
        </button>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          🛡️ Bộ lọc PII tại biên đang bật • Khối {consent?.grade || '11'}
        </span>
      </div>

      <h2 style={{ textAlign: 'center', marginTop: '8px', color: 'var(--text-main)', fontSize: '1.75rem', fontWeight: '800' }}>
        Góc Đồng Hành Thói Quen Số (Ẩn danh)
      </h2>

      {loading && (
        <div className="ai-loading-card text-center card" style={{ marginTop: '20px' }}>
          <div className="magic-spinner" style={{ fontSize: '2.8rem' }}>🔄</div>
          <p style={{ marginTop: '12px', fontWeight: 'bold' }}>
            Đang áp dụng ràng buộc phủ định &amp; tái tạo lời khuyên CBT sát thực tế hơn...
          </p>
        </div>
      )}

      {error && (
        <div className="card text-center" style={{ marginTop: '20px', color: '#ef4444' }}>
          ❌ {error}
        </div>
      )}

      {advice && !loading && (
        <div className="fade-in-up" style={{ marginTop: '20px' }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="panel-header-gradient">
              <h4>🌱 Trợ Lý Giáo Dục Học Đường T&amp;Check</h4>
              <span className="tech-badge">
                Mã tri thức: {advice.rag_chunk_id || 'REC_CBT_01'} {regenCount > 0 ? `• Tái tạo lần ${regenCount}` : ''}
              </span>
            </div>

            <div className="panel-scrollable-body">
              <div
                className="advice-box"
                style={{
                  background: 'rgba(245, 158, 11, 0.1)',
                  borderColor: 'rgba(245, 158, 11, 0.4)',
                  marginBottom: '20px'
                }}
              >
                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.6' }}>
                  ℹ️ <strong>Lưu ý giới hạn:</strong> {advice.disclaimer || DEFAULT_DISCLAIMER}
                </p>
              </div>

              {behaviorParagraphs.length > 0 && (
                <div className="ai-dashboard-section">
                  <h5>🔍 Phần 1. Nhận Xét Khách Quan Về Hành Vi</h5>
                  {behaviorParagraphs.map((p, i) => (
                    <p key={i} className="ai-text-para">{renderFormattedText(p)}</p>
                  ))}
                </div>
              )}

              {screeningParagraphs.length > 0 && (
                <div className="ai-dashboard-section">
                  <h5>🧩 Phần 2. Giải Thích Kết Quả Sàng Lọc Cục Bộ</h5>
                  {screeningParagraphs.map((p, i) => (
                    <p key={i} className="ai-text-para">{renderFormattedText(p)}</p>
                  ))}
                </div>
              )}

              {recommendationParagraphs.length > 0 && (
                <div className="ai-dashboard-section">
                  <h5>📘 Phần 3. Khuyến Nghị Cá Nhân Hóa Từ Kho Tri Thức CBT</h5>
                  <div className="advice-box" style={{ background: 'rgba(99, 102, 241, 0.06)' }}>
                    {recommendationParagraphs.map((p, i) => (
                      <p key={i} className="ai-text-para">{renderFormattedText(p)}</p>
                    ))}
                  </div>
                </div>
              )}

              {goalParagraphs.length > 0 && (
                <div className="ai-dashboard-section">
                  <h5>🎯 Phần 4. Mục Tiêu Thực Hành Nhỏ</h5>
                  <div className="advice-box" style={{ background: 'rgba(16, 185, 129, 0.08)' }}>
                    {goalParagraphs.map((p, i) => (
                      <p key={i} style={{ margin: 0, lineHeight: '1.7' }}>{renderFormattedText(p)}</p>
                    ))}
                  </div>
                </div>
              )}

              {encouragementParagraphs.length > 0 && (
                <div className="ai-dashboard-section">
                  <h5>💛 Phần 5. Lời Động Viên</h5>
                  <div className="premium-quote-box">
                    <span className="quote-icon-mark">“</span>
                    <div>
                      {encouragementParagraphs.map((p, i) => (
                        <p key={i}>{renderFormattedText(p)}</p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* KHUNG ĐÁNH GIÁ SAO BẮT BUỘC SAU KHI NHẬN TƯ VẤN */}
              <div
                ref={ratingBoxRef}
                style={{
                  marginTop: '24px',
                  padding: '22px',
                  borderRadius: '16px',
                  background: isRatingSubmitted
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'rgba(245, 158, 11, 0.09)',
                  border: isRatingSubmitted
                    ? '2px solid #10b981'
                    : '2px solid #f59e0b'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '1.05rem' }}>
                      ⭐ Đánh giá mức độ hữu ích của lời khuyên{' '}
                      <span style={{ color: '#ef4444' }}>(Bắt buộc)</span>
                    </strong>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                      Đánh giá của em được ẩn danh hoàn toàn và dùng để thống kê chất lượng tư vấn theo khối lớp.
                    </div>
                  </div>

                  {isRatingSubmitted && (
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '999px',
                        background: '#10b981',
                        color: '#fff',
                        fontSize: '0.8rem',
                        fontWeight: '700'
                      }}
                    >
                      ✓ Đã hoàn thành ({selectedStars}/5 ⭐)
                    </span>
                  )}
                </div>

                {/* HÀNG 5 NGÔI SAO */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= activeStarPreview;
                    return (
                      <button
                        key={star}
                        type="button"
                        disabled={isRatingSubmitted || submittingRating}
                        onMouseEnter={() => setHoveredStars(star)}
                        onMouseLeave={() => setHoveredStars(0)}
                        onClick={() => {
                          setSelectedStars(star);
                          setRatingWarning('');
                        }}
                        aria-label={`Đánh giá ${star} sao`}
                        style={{
                          fontSize: '2rem',
                          lineHeight: 1,
                          padding: '6px 10px',
                          borderRadius: '12px',
                          border: selectedStars === star ? '2px solid #f59e0b' : '1px solid rgba(150,150,150,0.3)',
                          background: filled ? 'rgba(245, 158, 11, 0.16)' : 'var(--bg-app)',
                          color: filled ? '#f59e0b' : '#94a3b8',
                          cursor: isRatingSubmitted ? 'default' : 'pointer',
                          transition: 'transform 0.12s ease'
                        }}
                      >
                        ★
                      </button>
                    );
                  })}

                  <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-main)' }}>
                    {activeStarPreview > 0
                      ? STAR_LABELS[activeStarPreview]
                      : 'Chạm vào ngôi sao để chọn mức đánh giá'}
                  </span>
                </div>

                {/* CHỌN LÝ DO KHI ĐÁNH GIÁ 1 - 3 SAO */}
                {selectedStars >= 1 && selectedStars <= 3 && !isRatingSubmitted && (
                  <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px dashed rgba(150,150,150,0.35)' }}>
                    <p style={{ margin: '0 0 10px 0', fontSize: '0.88rem', fontWeight: '700', color: '#d97706' }}>
                      Chọn điểm chưa phù hợp để hệ thống thống kê (hoặc tái tạo lời khuyên mới):
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                      {UNSUITABLE_REASONS.map((reason) => {
                        const isSelected = selectedReasonId === reason.id;
                        return (
                          <button
                            key={reason.id}
                            type="button"
                            onClick={() => setSelectedReasonId(reason.id)}
                            style={{
                              textAlign: 'left',
                              padding: '10px 14px',
                              borderRadius: '12px',
                              border: isSelected ? '2px solid #4f46e5' : '1px solid rgba(150,150,150,0.3)',
                              background: isSelected ? 'rgba(79, 70, 229, 0.14)' : 'var(--bg-app)',
                              color: 'var(--text-main)',
                              fontSize: '0.85rem',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            {isSelected ? '✅ ' : '👉 '}
                            {reason.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* NÚT XÁC NHẬN GỬI ĐÁNH GIÁ SAO */}
                {!isRatingSubmitted && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
                    <button
                      type="button"
                      disabled={submittingRating || selectedStars === 0}
                      onClick={handleConfirmStarRating}
                      style={{
                        padding: '11px 22px',
                        borderRadius: '999px',
                        border: 'none',
                        background: selectedStars > 0 ? '#10b981' : '#94a3b8',
                        color: '#fff',
                        fontWeight: '700',
                        fontSize: '0.92rem',
                        cursor: selectedStars > 0 ? 'pointer' : 'not-allowed'
                      }}
                    >
                      {submittingRating
                        ? 'Đang gửi đánh giá sao...'
                        : selectedStars > 0
                        ? `Gửi đánh giá ${selectedStars} ⭐`
                        : 'Chọn số sao để gửi đánh giá'}
                    </button>

                    {selectedStars >= 1 && selectedStars <= 3 && (
                      <button
                        type="button"
                        disabled={submittingRating}
                        onClick={handleRegenerateAdvice}
                        style={{
                          padding: '11px 18px',
                          borderRadius: '999px',
                          border: '1.5px solid #4f46e5',
                          background: 'rgba(79, 70, 229, 0.1)',
                          color: '#4f46e5',
                          fontWeight: '700',
                          fontSize: '0.88rem',
                          cursor: 'pointer'
                        }}
                      >
                        🔄 Tái tạo lời khuyên khác (Nhánh B)
                      </button>
                    )}
                  </div>
                )}

                {ratingWarning && (
                  <p style={{ margin: '12px 0 0 0', fontSize: '0.86rem', color: '#ef4444', fontWeight: '700' }}>
                    {ratingWarning}
                  </p>
                )}

                {branchNotice && (
                  <p style={{ margin: '12px 0 0 0', fontSize: '0.84rem', color: '#10b981', fontWeight: '700' }}>
                    {branchNotice}
                  </p>
                )}
              </div>

              {/* CHATBOT BRAM */}
              <Chatbot
                resultLevel={localPrediction?.result}
                predictedLevel={localPrediction?.predicted_level}
                surveyAnswers={surveyAnswers}
                userInfo={{ hours: localPrediction?.hours, grade: consent?.grade }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GeminiAdvice;