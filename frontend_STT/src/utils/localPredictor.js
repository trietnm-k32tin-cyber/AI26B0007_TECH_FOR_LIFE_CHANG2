// src/utils/localPredictor.js
const FACTOR_LABELS = {
  Q1: 'Bỏ lỡ kế hoạch học tập/công việc',
  Q2: 'Khó tập trung trong giờ học và làm bài',
  Q3: 'Mỏi cổ tay hoặc sau gáy khi dùng máy',
  Q4: 'Bồn chồn, khó chịu khi thiếu điện thoại',
  Q5: 'Thiếu kiên nhẫn khi không cầm máy',
  Q6: 'Luôn nghĩ đến điện thoại ngay cả khi không dùng',
  Q7: 'Khó dừng lại dù ảnh hưởng sinh hoạt',
  Q8: 'Thường xuyên kiểm tra mạng xã hội vì sợ bỏ lỡ (FOMO)',
  Q9: 'Sử dụng lâu hơn thời gian dự định',
  Q10: 'Gia đình/bạn bè nhắc nhở vì dùng quá nhiều'
};

const MOTIVE_LABELS = {
  study: 'Học tập và tra cứu bài vở',
  stress_relief: 'Giải tỏa căng thẳng, buồn chán',
  social_fomo: 'Kết nối bạn bè, sợ bỏ lỡ thông tin',
  habit_night: 'Thói quen lướt giải trí trước khi ngủ'
};

export function runLocalPrediction({ answers, hours, motive }) {
  let totalScore = 0;
  let maxQKey = 'Q9';
  let maxQVal = 0;
  const highSymptoms = [];

  for (let i = 1; i <= 10; i += 1) {
    const key = `Q${i}`;
    const val = Number(answers[key] || 1);
    totalScore += val;
    if (val > maxQVal) {
      maxQVal = val;
      maxQKey = key;
    }
    if (val >= 4) {
      highSymptoms.push(FACTOR_LABELS[key]);
    }
  }

  const numericHours = parseFloat(hours) || 0;
  // Tính điểm tổng hợp kết hợp SAS-SV (thang 10-60) và thời gian sử dụng thực tế
  const compositeIndex = totalScore + (numericHours >= 5 ? 6 : numericHours >= 3.5 ? 3 : 0);

  let predictedLevel = 0;
  let resultStr = 'Thấp';

  if (compositeIndex >= 38 || totalScore >= 36) {
    predictedLevel = 2;
    resultStr = 'Cao';
  } else if (compositeIndex >= 24 || totalScore >= 22) {
    predictedLevel = 1;
    resultStr = 'Trung bình';
  }

  const primaryFactor =
    maxQVal >= 4
      ? FACTOR_LABELS[maxQKey]
      : numericHours >= 4.5
      ? `Thời lượng sử dụng cao (${numericHours} giờ/ngày)`
      : MOTIVE_LABELS[motive] || 'Duy trì nhịp sử dụng hiện tại';

  return {
    predicted_level: predictedLevel,
    result: resultStr,
    total_score: totalScore,
    hours: numericHours,
    motive_label: MOTIVE_LABELS[motive] || 'Học tập & giải trí',
    primary_factor: primaryFactor,
    symptoms: highSymptoms.slice(0, 3)
  };
}