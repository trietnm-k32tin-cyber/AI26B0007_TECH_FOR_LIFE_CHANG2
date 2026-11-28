// src/App.jsx
import React, { useState, useEffect } from 'react';
import GeminiAdvice from './GeminiAdvice';
import ConsentModal from './components/ConsentModal';
import MyDataModal from './components/MyDataModal';
import AnonymousStatsModal from './components/AnonymousStatsModal';
import Layer2AccountModal from './components/Layer2AccountModal';
import { scrubPII } from './utils/piiFilter';
import './App.css';
import './SidebarLayout.css';

const QUESTIONS = [
  'Bỏ lỡ công việc theo kế hoạch do sử dụng điện thoại thông minh.',
  'Khó tập trung trong lớp, trong khi làm bài tập hoặc trong khi làm việc do sử dụng điện thoại thông minh.',
  'Cảm thấy đau nhức ở cổ tay hoặc sau gáy trong khi sử dụng điện thoại thông minh.',
  'Sẽ không chịu đựng được nếu không có điện thoại thông minh.',
  'Cảm thấy thiếu kiên nhẫn và bực bội khi không có điện thoại thông minh.',
  'Có điện thoại thông minh trong tâm trí ngay cả khi bạn không sử dụng nó.',
  'Bạn sẽ không bao giờ từ bỏ việc sử dụng điện thoại thông minh của mình ngay cả khi cuộc sống hàng ngày của bạn đã bị ảnh hưởng rất nhiều bởi nó.',
  'Thường xuyên kiểm tra điện thoại thông minh để không bỏ lỡ những cuộc trò chuyện hay thông tin trên mạng xã hội.',
  'Sử dụng điện thoại thông minh lâu hơn dự định.',
  'Những người xung quanh (gia đình, bạn bè) phàn nàn về việc bạn dành quá nhiều thời gian cho điện thoại thông minh.'
];

const MOTIVE_LABELS = {
  stress_relief: 'Giải tỏa căng thẳng, mệt mỏi hoặc buồn chán',
  study: 'Học tập, tra cứu tài liệu và làm bài nhóm',
  social_fomo: 'Kết nối bạn bè, sợ bỏ lỡ tin nhắn/mạng xã hội',
  habit_night: 'Thói quen lướt giải trí trước khi đi ngủ'
};

const FACTOR_LABELS = {
  Q1: 'Bỏ lỡ kế hoạch học tập/công việc',
  Q2: 'Khó tập trung trong giờ học và làm bài',
  Q3: 'Đau mỏi cổ tay hoặc vùng cổ vai gáy',
  Q4: 'Phụ thuộc tâm lý khi thiếu điện thoại',
  Q5: 'Bứt rứt, thiếu kiên nhẫn khi không dùng máy',
  Q6: 'Bận tâm liên tục đến điện thoại',
  Q7: 'Khó từ bỏ thói quen dù đã bị ảnh hưởng',
  Q8: 'Kiểm tra mạng xã hội/tin nhắn liên tục (FOMO)',
  Q9: 'Sử dụng vượt quá thời gian dự định',
  Q10: 'Người xung quanh phàn nàn về thời lượng dùng máy'
};

const LOCAL_MEMORY_KEY = 'tcheck_local_memory_v1';
const ALIAS_STORAGE_KEY = 'tcheck_alias_id_v1';
const CONSENT_STORAGE_KEY = 'tcheck_consent_v1';
const LAYER2_USERNAME_KEY = 'tcheck_layer2_username_v1';

// Đồng hồ đo mức độ SAS-SV hiển thị kết quả từ mô hình OpenVINO
function SasGaugeWidget({ prediction }) {
  const score = prediction?.total_score || 0;
  const label = prediction?.result || 'Chưa đánh giá';
  const maxScore = 60;
  const ratio = Math.min(Math.max(score / maxScore, 0), 1);
  const needleAngle = -90 + ratio * 180;

  const badgeColor =
    label.includes('Cao') || label.includes('Nghiện')
      ? '#ef4444'
      : label.includes('Trung bình') || label.includes('Vừa')
      ? '#f59e0b'
      : '#10b981';

  return (
    <div className="sidebar-gauge-card">
      <div className="gauge-title">Mức độ sử dụng smartphone (OpenVINO)</div>
      <svg viewBox="0 0 200 115" className="gauge-svg">
        <path
          d="M 20 100 A 80 80 0 0 1 73 25"
          fill="none"
          stroke="#10b981"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 78 23 A 80 80 0 0 1 128 25"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="16"
        />
        <path
          d="M 133 27 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#ef4444"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <g transform={`translate(100, 100) rotate(${needleAngle})`}>
          <polygon points="-4,0 4,0 0,-64" fill="var(--text-main)" />
          <circle cx="0" cy="0" r="7" fill="var(--text-main)" />
        </g>
      </svg>

      <div
        className="gauge-value"
        style={{ color: prediction ? badgeColor : 'var(--text-muted)' }}
      >
        {prediction ? `${label} (${score}/60)` : 'Chưa sàng lọc (0/60)'}
      </div>
      <div className="gauge-scale">
        <span>0</span>
        <span>0–60</span>
      </div>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeNav, setActiveNav] = useState('consent');
  const [step, setStep] = useState(0);

  const [consent, setConsent] = useState({
    layer1Accepted: false,
    layer2Enabled: false,
    grade: '11'
  });
  const [aliasId, setAliasId] = useState(null);
  const [layer2Username, setLayer2Username] = useState(null);
  const [localMemory, setLocalMemory] = useState(null);

  const [showMyDataModal, setShowMyDataModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showLayer2Modal, setShowLayer2Modal] = useState(false);
  const [aliasHistoryList, setAliasHistoryList] = useState([]);
  const [currentHistoryRecordId, setCurrentHistoryRecordId] = useState(null);

  const [usageMeta, setUsageMeta] = useState({
    hours: 4,
    motive: 'stress_relief'
  });
  const [answers, setAnswers] = useState({});
  const [predictionResult, setPredictionResult] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [predictError, setPredictError] = useState('');
  const [userCount, setUserCount] = useState(0);

  const [geminiAdvice, setGeminiAdvice] = useState(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState('');
  const [adviceRated, setAdviceRated] = useState(false);

  const parseSafeJson = async (res) => {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch (err) {
      throw new Error(`Máy chủ gặp phản hồi lỗi (${res.status}): ${text.substring(0, 100)}`);
    }
  };

  const loadAliasHistory = async (targetAlias) => {
    if (!targetAlias) {
      setAliasHistoryList([]);
      return;
    }
    try {
      const res = await fetch(`/api/history/${encodeURIComponent(targetAlias)}`);
      if (!res.ok) return;
      const data = await parseSafeJson(res);
      if (Array.isArray(data.records)) {
        setAliasHistoryList(data.records);
      }
    } catch (err) {
      console.error('Lỗi tải lịch sử bí danh:', err);
    }
  };

  const fetchUserCount = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await parseSafeJson(res);
        setUserCount(data.total_users || 0);
      }
    } catch (error) {
      console.error('Lỗi lấy tổng số lượng người tham gia:', error);
    }
  };

  useEffect(() => {
    try {
      const savedConsent = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) || 'null');
      const savedAlias = localStorage.getItem(ALIAS_STORAGE_KEY);
      const savedUsername = localStorage.getItem(LAYER2_USERNAME_KEY);
      const savedMem = JSON.parse(localStorage.getItem(LOCAL_MEMORY_KEY) || 'null');

      if (savedConsent?.layer2Enabled && savedAlias) {
        setConsent(savedConsent);
        setAliasId(savedAlias);
        if (savedUsername) setLayer2Username(savedUsername);
        setActiveNav('screening');
        setStep(0);
        loadAliasHistory(savedAlias);
      }
      if (savedMem) {
        setLocalMemory(savedMem);
      }
    } catch (err) {
      console.error('Lỗi đọc bộ nhớ cục bộ:', err);
    }
    fetchUserCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const handleConfirmConsent = (newConsent) => {
    setConsent(newConsent);
    if (newConsent.layer2Enabled) {
      if (!aliasId) {
        setShowLayer2Modal(true);
        return;
      }
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(newConsent));
      loadAliasHistory(aliasId);
    } else {
      setAliasId(null);
      setLayer2Username(null);
      setAliasHistoryList([]);
      setCurrentHistoryRecordId(null);
      localStorage.removeItem(ALIAS_STORAGE_KEY);
      localStorage.removeItem(LAYER2_USERNAME_KEY);
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    }
    setActiveNav('screening');
    setStep(0);
  };

  const handleToggleLayer2 = (enabled) => {
    if (enabled && !aliasId) {
      setShowMyDataModal(false);
      setShowLayer2Modal(true);
      return;
    }
    const updated = { ...consent, layer2Enabled: enabled };
    setConsent(updated);
    if (enabled && aliasId) {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(updated));
      loadAliasHistory(aliasId);
    } else {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    }
  };

  const handleSaveLocalMemory = (memObj) => {
    setLocalMemory(memObj);
    localStorage.setItem(LOCAL_MEMORY_KEY, JSON.stringify(memObj));
  };

  const handleHardDeleteAll = async () => {
    if (aliasId) {
      try {
        await fetch(`/api/history/${encodeURIComponent(aliasId)}`, {
          method: 'DELETE'
        });
      } catch (err) {
        console.error('Lỗi xóa cứng trên máy chủ:', err);
      }
    }
    localStorage.removeItem(LOCAL_MEMORY_KEY);
    localStorage.removeItem(ALIAS_STORAGE_KEY);
    localStorage.removeItem(LAYER2_USERNAME_KEY);
    localStorage.removeItem(CONSENT_STORAGE_KEY);
    setLocalMemory(null);
    setAliasId(null);
    setLayer2Username(null);
    setAliasHistoryList([]);
    setCurrentHistoryRecordId(null);
    setConsent((prev) => ({ ...prev, layer2Enabled: false }));
  };

  const handleOptionChange = (qIndex, value) => {
    setAnswers((prev) => ({ ...prev, [`Q${qIndex}`]: parseInt(value, 10) }));
  };

  const nextStep = () => {
    if (step > 0 && !answers[`Q${step}`]) {
      alert('Vui lòng chọn một mức độ phù hợp với bạn!');
      return;
    }
    setStep((prev) => prev + 1);
  };

  const prevStep = () => setStep((prev) => (prev > 0 ? prev - 1 : 0));

  // GỌI MÔ HÌNH HỌC MÁY / OPENVINO TẠI BACKEND (/api/predict) — KHÔNG GỬI PII
  const runModelAssessment = async () => {
    if (!answers['Q10']) {
      alert('Vui lòng chọn mức độ cho câu hỏi cuối cùng!');
      return;
    }

    setPredictLoading(true);
    setPredictError('');

    const totalScore = Object.values(answers).reduce(
      (sum, val) => sum + Number(val || 0),
      0
    );
    const hoursNum = parseFloat(usageMeta.hours);

    // Xác định câu hỏi có điểm cao nhất làm fallback nếu backend chỉ trả về nhãn lớp
    let topQKey = 'Q1';
    let topQVal = 0;
    Object.entries(answers).forEach(([k, v]) => {
      if (Number(v) > topQVal) {
        topQVal = Number(v);
        topQKey = k;
      }
    });

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...answers,
          tg_sudung_dt: hoursNum,
          Tong: totalScore,
          alias_id: consent.layer2Enabled ? aliasId : null,
          motive: usageMeta.motive
        })
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        throw new Error(data.detail || 'Lỗi khi chạy mô hình dự đoán OpenVINO.');
      }

      const normalizedPrediction = {
        ...data,
        result: data.result || data.risk_level || data.prediction || 'Trung bình',
        total_score: data.total_score ?? totalScore,
        hours: hoursNum,
        primary_factor: data.primary_factor || FACTOR_LABELS[topQKey],
        motive_label: MOTIVE_LABELS[usageMeta.motive] || usageMeta.motive
      };

      setPredictionResult(normalizedPrediction);
      setCurrentHistoryRecordId(data.history_record_id || null);
      setGeminiAdvice(null);
      setGeminiError('');
      setAdviceRated(false);

      handleSaveLocalMemory({
        risk_level: normalizedPrediction.result,
        total_score: normalizedPrediction.total_score,
        latest_advice_summary: 'Đã phân tích bằng mô hình học máy OpenVINO',
        regen_count: 0
      });

      if (consent.layer2Enabled && aliasId) {
        await loadAliasHistory(aliasId);
      }

      fetchUserCount();
      setStep(11);
    } catch (err) {
      setPredictError(err.message || 'Không thể kết nối mô hình dự đoán lúc này.');
    } finally {
      setPredictLoading(false);
    }
  };

  // Gọi Cổng tư vấn Gemini (Chỉ gửi dữ liệu đã qua Bộ lọc thông tin PII)
  const fetchGeminiAdvice = async (
    overridePrediction = null,
    overrideRecordId = undefined,
    overrideAnswers = null
  ) => {
    const activePred = overridePrediction || predictionResult;
    const activeRecId =
      overrideRecordId !== undefined ? overrideRecordId : currentHistoryRecordId;
    const activeAns = overrideAnswers || answers;

    if (!activePred) {
      setActiveNav('screening');
      return;
    }
    setActiveNav('advice');
    setGeminiLoading(true);
    setGeminiError('');
    setAdviceRated(false);
    try {
      const res = await fetch('/api/gemini-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alias_id: consent.layer2Enabled ? aliasId : null,
          consent_layer_2: Boolean(consent.layer2Enabled),
          record_id: activeRecId,
          grade: consent.grade,
          hours: activePred.hours,
          result_level: activePred.result,
          primary_factor: scrubPII(activePred.primary_factor),
          motive: scrubPII(activePred.motive_label),
          survey_data: {
            Tong: activePred.total_score,
            ...activeAns
          }
        })
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        throw new Error(data.detail || 'Không thể tải nội dung hỗ trợ giáo dục từ hệ thống.');
      }
      setGeminiAdvice(data);

      if (consent.layer2Enabled && aliasId) {
        await loadAliasHistory(aliasId);
      }
    } catch (err) {
      setGeminiError(err.message || 'Không thể kết nối Cổng tư vấn lúc này.');
    } finally {
      setGeminiLoading(false);
    }
  };

  const resetSurvey = () => {
    setAnswers({});
    setStep(0);
    setPredictionResult(null);
    setCurrentHistoryRecordId(null);
    setPredictError('');
    setGeminiAdvice(null);
    setGeminiError('');
    setAdviceRated(false);
    setActiveNav('screening');
  };

  const getBadgeStyle = (resultStr) => {
    const text = resultStr || '';
    if (text.includes('Cao') || text.includes('Nghiện')) {
      return {
        border: '2px solid #ef4444',
        color: '#ff6b6b',
        bg: 'rgba(239, 68, 68, 0.15)'
      };
    }
    if (text.includes('Trung bình') || text.includes('Vừa')) {
      return {
        border: '2px solid #f59e0b',
        color: '#fbbf24',
        bg: 'rgba(245, 158, 11, 0.15)'
      };
    }
    return {
      border: '2px solid #10b981',
      color: '#34d399',
      bg: 'rgba(16, 185, 129, 0.15)'
    };
  };

  const handleSidebarNav = (target) => {
    if (activeNav === 'advice' && geminiAdvice && !adviceRated && target !== 'advice') {
      alert('Em vui lòng đánh giá sao (1–5 ⭐) cho lời khuyên tư vấn trước khi chuyển sang mục khác nhé!');
      return;
    }
    setMobileMenuOpen(false);
    if (target === 'mydata') {
      setShowMyDataModal(true);
      return;
    }
    if (target === 'stats') {
      setShowStatsModal(true);
      return;
    }
    if (target === 'layer2' || target === 'history') {
      if (aliasId) loadAliasHistory(aliasId);
      setShowLayer2Modal(true);
      return;
    }
    setActiveNav(target);
    if (target === 'advice' && predictionResult && !geminiAdvice && !geminiLoading) {
      fetchGeminiAdvice();
    }
  };

  const getHeaderMeta = () => {
    if (activeNav === 'consent') {
      return {
        title: 'Biểu mẫu Đồng ý Hai Lớp & Bảo mật Biên',
        subtitle: 'Cấu hình quyền xử lý ẩn danh và lưu lịch sử bí danh tự nguyện'
      };
    }
    if (activeNav === 'advice') {
      return {
        title: 'Tư vấn AI với Gemini & Kho tri thức CBT',
        subtitle: 'Đang hoạt động • Bộ lọc PII tại biên tự động che thông tin cá nhân'
      };
    }
    return {
      title: 'T&Check — Đánh giá Thói quen Số (OpenVINO ML)',
      subtitle: 'DỰ ĐOÁN BẰNG MÔ HÌNH HỌC MÁY ẨN DANH VÀ HỖ TRỢ GIÁO DỤC CHO HỌC SINH THPT'
    };
  };

  const headerMeta = getHeaderMeta();

  return (
    <div className="sidebar-shell" data-theme={theme}>
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* CỘT ĐIỀU HƯỚNG BÊN TRÁI */}
      <aside className={`left-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand-header">
            <span className="brand-sparkle">✦</span>
            <div>
              <h2 className="brand-title">Trợ Lý Học Đường</h2>
              <span className="brand-sub">T&amp;Check • Trò chuyện ẩn danh</span>
            </div>
          </div>

          <div className="session-pill">
            Mã phiên: <strong>{aliasId || 'PHIÊN ẨN DANH'}</strong>
          </div>

          <SasGaugeWidget prediction={predictionResult} />

          <nav className="sidebar-nav-list">
            <button
              type="button"
              className={`sidebar-nav-item ${activeNav === 'screening' ? 'active' : ''}`}
              onClick={() => handleSidebarNav('screening')}
            >
              <span className="nav-icon">🏠</span>
              <span>Trang chủ &amp; Sàng lọc</span>
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${activeNav === 'advice' ? 'active' : ''}`}
              onClick={() => handleSidebarNav('advice')}
            >
              <span className="nav-icon">✨</span>
              <span>Tư vấn AI &amp; CBT</span>
            </button>

            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => handleSidebarNav('mydata')}
            >
              <span className="nav-icon">🛡️</span>
              <span>Dữ liệu của tôi</span>
            </button>

            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => handleSidebarNav('stats')}
            >
              <span className="nav-icon">📊</span>
              <span>Thống kê ẩn danh</span>
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${activeNav === 'consent' ? 'active' : ''}`}
              onClick={() => handleSidebarNav('consent')}
            >
              <span className="nav-icon">🔒</span>
              <span>Đồng ý ({consent.layer2Enabled ? 'Lớp 2: Bật' : 'Chỉ Lớp 1'})</span>
            </button>

            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => handleSidebarNav('layer2')}
            >
              <span className="nav-icon">🔐</span>
              <span>Tài khoản &amp; Khảo sát Lớp 2 ({aliasHistoryList.length})</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer-group">
          <div className="sidebar-count-pill">
            👥 Tổng lượt sàng lọc: <strong>{userCount}</strong>
          </div>

          <div className="sidebar-bottom-card">
            <div className="anon-avatar">🛡️</div>
            <div className="anon-meta">
              <strong>Khối {consent.grade} • Ẩn danh</strong>
              <span>
                {consent.layer2Enabled ? 'Lớp 2: Lưu bí danh 30d' : 'Lớp 1: Không lưu máy chủ'}
              </span>
            </div>
            <button
              type="button"
              className="theme-mini-btn"
              onClick={toggleTheme}
              title="Đổi giao diện Sáng / Tối"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </aside>

      {/* VÙNG NỘI DUNG CHÍNH BÊN PHẢI */}
      <div className="right-workspace">
        <header className="workspace-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="mobile-hamburger"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Mở menu điều hướng"
            >
              ☰
            </button>
            <div>
              <h1 className="workspace-title">{headerMeta.title}</h1>
              <span className="workspace-status">● {headerMeta.subtitle}</span>
            </div>
          </div>

          <button
            type="button"
            className="topbar-history-btn"
            onClick={() => handleSidebarNav('layer2')}
            title="Quản lý khảo sát & lời tư vấn Lớp 2"
          >
            🔐 Lớp 2 ({aliasHistoryList.length})
          </button>
        </header>

        <main className="workspace-body">
          {activeNav === 'consent' && (
            <div className="card shadow-animated" style={{ maxWidth: '640px', margin: '0 auto' }}>
              <ConsentModal initialConsent={consent} onConfirm={handleConfirmConsent} />
            </div>
          )}

          {activeNav === 'screening' && (
            <>
              {step < 11 && (
                <div className="card shadow-animated" style={{ maxWidth: '720px', margin: '0 auto' }}>
                  {step === 0 && (
                    <div className="fade-in">
                      <h3 className="section-title">📱 Thói quen sử dụng hiện tại</h3>
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
                        Chỉ gửi các chỉ số hành vi ẩn danh tới mô hình học máy OpenVINO, tuyệt đối không thu thập họ tên hay tên trường.
                      </p>

                      <div className="form-group range-group">
                        <label style={{ margin: 0 }}>
                          Thời gian sử dụng TB/ngày: <strong>{usageMeta.hours} giờ/ngày</strong>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="24"
                          step="0.5"
                          value={usageMeta.hours}
                          onChange={(e) =>
                            setUsageMeta((prev) => ({ ...prev, hours: e.target.value }))
                          }
                          className="slider"
                        />
                      </div>

                      <div className="form-group" style={{ marginTop: '18px' }}>
                        <label>Động cơ sử dụng điện thoại nhiều nhất của em là gì?</label>
                        <select
                          value={usageMeta.motive}
                          onChange={(e) =>
                            setUsageMeta((prev) => ({ ...prev, motive: e.target.value }))
                          }
                        >
                          <option value="stress_relief">
                            Giải tỏa căng thẳng, mệt mỏi hoặc buồn chán
                          </option>
                          <option value="study">Học tập, tra cứu tài liệu và làm bài nhóm</option>
                          <option value="social_fomo">
                            Kết nối bạn bè, sợ bỏ lỡ tin nhắn/mạng xã hội
                          </option>
                          <option value="habit_night">
                            Thói quen lướt giải trí trước khi đi ngủ
                          </option>
                        </select>
                      </div>

                      <button className="btn-primary" onClick={() => setStep(1)}>
                        Bắt đầu trả lời 10 câu hỏi SAS-SV 🚀
                      </button>
                    </div>
                  )}

                  {step >= 1 && step <= 10 && (
                    <div className="fade-in question-container">
                      <span className="question-counter">
                        Câu hỏi {step} / {QUESTIONS.length}
                      </span>
                      <h2 className="question-text">{QUESTIONS[step - 1]}</h2>

                      <div className="options-wrapper">
                        <span className="label-hint left">Rất không đồng ý</span>
                        <div className="options-flex">
                          {[1, 2, 3, 4, 5, 6].map((num) => (
                            <label
                              key={num}
                              className={`option-card ${
                                answers[`Q${step}`] === num ? 'selected' : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name={`Q${step}`}
                                value={num}
                                checked={answers[`Q${step}`] === num}
                                onChange={() => handleOptionChange(step, num)}
                              />
                              <span className="num-text">{num}</span>
                            </label>
                          ))}
                        </div>
                        <span className="label-hint right">Rất đồng ý</span>
                      </div>

                      {predictError && (
                        <p style={{ color: '#ef4444', fontSize: '0.9rem', marginTop: '10px' }}>
                          ❌ {predictError}
                        </p>
                      )}

                      <div className="nav-buttons">
                        <button className="btn-secondary" onClick={prevStep} disabled={predictLoading}>
                          Quay lại
                        </button>
                        {step < 10 ? (
                          <button className="btn-primary" onClick={nextStep}>
                            Tiếp theo ➡️
                          </button>
                        ) : (
                          <button
                            className="btn-accent"
                            onClick={runModelAssessment}
                            disabled={predictLoading}
                          >
                            {predictLoading
                              ? 'Đang chạy mô hình OpenVINO... ⏳'
                              : 'Phân Tích Với Mô Hình Học Máy 🧠'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 11 && predictionResult && (
                <div
                  className="card text-center standard-result-view fade-in"
                  style={{ maxWidth: '640px', margin: '0 auto' }}
                >
                  <div className="success-icon">🎯</div>
                  <h3>Kết quả phân tích mô hình OpenVINO (Khối {consent.grade})</h3>
                  <p className="school-tag">
                    Điểm SAS-SV: {predictionResult.total_score}/60 • Thời gian TB:{' '}
                    {predictionResult.hours}h/ngày
                  </p>

                  <div
                    className="result-badge-custom-fix"
                    style={{
                      padding: '14px 28px',
                      borderRadius: '12px',
                      display: 'inline-block',
                      margin: '18px 0',
                      fontWeight: '800',
                      fontSize: '1.4rem',
                      textTransform: 'uppercase',
                      border: getBadgeStyle(predictionResult.result).border,
                      color: getBadgeStyle(predictionResult.result).color,
                      backgroundColor: getBadgeStyle(predictionResult.result).bg
                    }}
                  >
                    Mức độ nguy cơ: {predictionResult.result}
                  </div>

                  <div
                    style={{
                      padding: '12px 16px',
                      borderRadius: '12px',
                      background: 'rgba(79, 70, 229, 0.08)',
                      border: '1px solid rgba(79, 70, 229, 0.25)',
                      textAlign: 'left',
                      fontSize: '0.9rem',
                      marginBottom: '12px',
                      lineHeight: '1.6'
                    }}
                  >
                    <div>
                      • <strong>Yếu tố hành vi nổi bật:</strong>{' '}
                      {predictionResult.primary_factor}
                    </div>
                    <div>
                      • <strong>Động cơ chính:</strong> {predictionResult.motive_label}
                    </div>
                    {predictionResult.model_used && (
                      <div>
                        • <strong>Mô hình suy luận:</strong> {predictionResult.model_used}
                      </div>
                    )}
                  </div>

                  <p
                    style={{
                      fontSize: '0.88rem',
                      color: 'var(--text-muted)',
                      background: 'rgba(245, 158, 11, 0.08)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      marginTop: '12px',
                      marginBottom: '20px',
                      lineHeight: '1.55',
                      textAlign: 'left'
                    }}
                  >
                    ℹ️ <strong>Lưu ý giới hạn:</strong> Kết quả của hệ thống chỉ mang tính sàng lọc
                    và hỗ trợ giáo dục thói quen sử dụng điện thoại, không phải kết luận chẩn đoán
                    y khoa hay điều trị tâm lý.
                  </p>

                  <div
                    className="gemini-trigger-zone-block"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      alignItems: 'center'
                    }}
                  >
                    <button
                      className="btn-primary gemini-btn"
                      onClick={() => fetchGeminiAdvice()}
                      style={{ width: '100%', maxWidth: '380px' }}
                    >
                      ✨ Nhận hỗ trợ giáo dục cá nhân hóa (Qua Bộ lọc PII)
                    </button>

                    <button
                      className="btn-secondary"
                      onClick={resetSurvey}
                      style={{ width: '100%', maxWidth: '380px' }}
                    >
                      Thực hiện lại khảo sát 🔄
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {activeNav === 'advice' && (
            <div style={{ maxWidth: '900px', margin: '0 auto' }}>
              {!predictionResult ? (
                <div className="card text-center">
                  <p style={{ marginBottom: '14px' }}>
                    Em hãy hoàn thành nhanh 10 câu hỏi SAS-SV để mô hình OpenVINO đánh giá mức độ
                    trước khi nhận tư vấn nhé!
                  </p>
                  <button
                    className="btn-primary"
                    style={{ maxWidth: '280px', margin: '0 auto' }}
                    onClick={() => setActiveNav('screening')}
                  >
                    Đi tới bài đánh giá SAS-SV →
                  </button>
                </div>
              ) : geminiLoading ? (
                <div className="card text-center ai-loading-card">
                  <div className="magic-spinner" style={{ fontSize: '2.5rem' }}>
                    🌱
                  </div>
                  <p style={{ marginTop: '10px', fontWeight: '600' }}>
                    Đang truy xuất Kho tri thức RAG &amp; tạo khuyến nghị CBT...
                  </p>
                </div>
              ) : geminiError ? (
                <div className="card text-center">
                  <p className="error-text-glow" style={{ color: '#ef4444' }}>
                    ❌ {geminiError}
                  </p>
                  <button
                    className="btn-primary"
                    style={{ maxWidth: '240px', margin: '12px auto 0' }}
                    onClick={() => fetchGeminiAdvice()}
                  >
                    Thử kết nối lại 🔄
                  </button>
                </div>
              ) : (
                geminiAdvice && (
                  <GeminiAdvice
                    initialAdvice={geminiAdvice}
                    localPrediction={predictionResult}
                    consent={consent}
                    aliasId={aliasId}
                    surveyAnswers={answers}
                    onSaveLocalMemory={handleSaveLocalMemory}
                    onRatingComplete={setAdviceRated}
                    onBack={() => setActiveNav('screening')}
                  />
                )
              )}
            </div>
          )}
        </main>
      </div>

      {showLayer2Modal && (
        <Layer2AccountModal
          isLoggedIn={Boolean(consent.layer2Enabled && aliasId)}
          aliasId={aliasId}
          username={layer2Username}
          grade={consent.grade}
          records={aliasHistoryList}
          onAuthSuccess={({ aliasId: newAlias, username: uname, grade: uGrade }) => {
            const updatedConsent = { layer1Accepted: true, layer2Enabled: true, grade: uGrade };
            setConsent(updatedConsent);
            setAliasId(newAlias);
            setLayer2Username(uname);
            localStorage.setItem(ALIAS_STORAGE_KEY, newAlias);
            localStorage.setItem(LAYER2_USERNAME_KEY, uname);
            localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(updatedConsent));
            loadAliasHistory(newAlias);
            setActiveNav('screening');
          }}
          onLogoutLayer2={() => {
            setConsent((prev) => ({ ...prev, layer2Enabled: false }));
            setAliasId(null);
            setLayer2Username(null);
            setAliasHistoryList([]);
            setCurrentHistoryRecordId(null);
            localStorage.removeItem(ALIAS_STORAGE_KEY);
            localStorage.removeItem(LAYER2_USERNAME_KEY);
            localStorage.removeItem(CONSENT_STORAGE_KEY);
            setShowLayer2Modal(false);
          }}
          onRefreshRecords={loadAliasHistory}
          onGenerateAdviceForRecord={(rec) => {
            const sum = rec.structured_summary || {};
            const recAnswers = sum.survey_answers || answers;
            const recPrediction = {
              result: rec.risk_level,
              total_score: sum.total_score || 0,
              hours: sum.hours || 0,
              primary_factor: rec.primary_factor,
              motive_label: MOTIVE_LABELS[sum.motive] || sum.motive || ''
            };
            if (sum.survey_answers) setAnswers(sum.survey_answers);
            setPredictionResult(recPrediction);
            setCurrentHistoryRecordId(rec.id);
            setShowLayer2Modal(false);
            fetchGeminiAdvice(recPrediction, rec.id, recAnswers);
          }}
          onClose={() => setShowLayer2Modal(false)}
        />
      )}

      {showMyDataModal && (
        <MyDataModal
          consent={consent}
          aliasId={aliasId}
          localMemory={localMemory}
          onToggleLayer2={handleToggleLayer2}
          onHardDeleteAll={handleHardDeleteAll}
          onClose={() => setShowMyDataModal(false)}
        />
      )}

      {showStatsModal && (
        <AnonymousStatsModal onClose={() => setShowStatsModal(false)} />
      )}
    </div>
  );
}

export default App;