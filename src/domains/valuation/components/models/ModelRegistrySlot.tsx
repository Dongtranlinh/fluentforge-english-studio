import React from 'react';
import { Calculator, Layers, Sparkles } from 'lucide-react';
import { KbAssetType } from '../../../../engines/knowledge/types';

const PLANNED_MODELS: Record<
  KbAssetType,
  Array<{ title: string; formulaHint: string; desc: string }>
> = {
  bds: [
    {
      title: 'Bảng Lưới Điều Chỉnh So Sánh Thị Trường (Market Adjustment Grid)',
      formulaHint: 'Tự động tính tỷ lệ điều chỉnh thuần / gộp & kiểm tra ngưỡng chuẩn mực TT 42/2024',
      desc: 'Nhập thông số Tài sản thẩm định & 3–5 TSSS, tự tính mức giá chỉ dẫn và kiểm soát độ lệch.',
    },
    {
      title: 'Mô hình Thặng dư & Dòng tiền chiết khấu BĐS (Residual & DCF)',
      formulaHint: 'RLV = PV(GDV) - PV(Chi phí phát triển + Lợi nhuận nhà đầu tư)',
      desc: 'Mô phỏng tiến độ bán hàng, chi phí xây dựng theo năm và độ nhạy tỷ suất chiết khấu.',
    },
  ],
  'may-thiet-bi': [
    {
      title: 'Bảng Tính Chi Phí Thay Thế & Hao Mòn Tổng Hợp Máy Thiết Bị',
      formulaHint: 'V = C_mới × (1 - H_hữu_hình) - D_chức_năng - D_kinh_tế',
      desc: 'Hỗ trợ quy đổi chỉ số giá thiết bị nhập khẩu, hệ số công suất (0.6–0.7) và phân rã bộ phận chính/phụ.',
    },
  ],
  tsvh: [
    {
      title: 'Mô hình Tiền Bản Quyền Tiết Kiệm & Lá Chắn Thuế Khấu Hao (Royalty + TAB)',
      formulaHint: 'V_TSVH = ∑ PV(Royalty sau thuế) × Hệ số TAB',
      desc: 'Bảng dòng tiền dự phóng doanh thu, tỷ lệ royalty, chi phí duy trì bảo hộ và hệ số TAB tự động.',
    },
    {
      title: 'Mô hình Lợi Nhuận Siêu Ngạch Đa Kỳ (MEEM)',
      formulaHint: 'Trừ chi phí sử dụng tài sản đóng góp (Contributory Asset Charges - CAC)',
      desc: 'Tách phần thu nhập thuộc về Vốn lưu động, TSCĐ hữu hình và Nhân sự khỏi dòng tiền TSVH.',
    },
  ],
  'doanh-nghiep': [
    {
      title: 'Mô hình Định Giá Doanh Nghiệp WACC + FCFF / FCFE 2 Giai Đoạn',
      formulaHint: 'EV = ∑ FCFF_t / (1+WACC)^t + TV_n / (1+WACC)^n',
      desc: 'Tự tính WACC (CAPM), giá trị cuối kỳ Gordon và cầu nối từ Enterprise Value sang Giá trị vốn chủ.',
    },
  ],
};

export const ModelRegistrySlot: React.FC<{ assetType: KbAssetType; assetTitle: string }> = ({
  assetType,
  assetTitle,
}) => {
  const models = PLANNED_MODELS[assetType] ?? [];

  return (
    <div className="stack-md">
      <div
        className="card stack-sm"
        style={{
          padding: '1.25rem',
          background: 'var(--primary-soft)',
          border: '1px solid var(--secondary-border)',
        }}
      >
        <div className="toolbar-group" style={{ gap: '0.5rem' }}>
          <Calculator size={18} style={{ color: 'var(--primary)' }} />
          <strong>Khung Mô Hình Hóa ({assetTitle} — Tab Model)</strong>
          <span className="pill pill-teal">Đã chuẩn hóa bảng kb_models cho Giai đoạn 2</span>
        </div>
        <p className="small-text muted-text">
          Cấu trúc cơ sở dữ liệu (<code>kb_models</code> lưu thông số đầu vào &amp; kịch bản tính toán) và slot giao diện đã được khóa sẵn tại đây để lập trình bảng tính tự động ở Giai đoạn 2 mà không cần sửa lại kiến trúc.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
        {models.map((m, idx) => (
          <div key={idx} className="card stack-sm" style={{ padding: '1.15rem' }}>
            <div className="toolbar-group" style={{ gap: '0.4rem' }}>
              <Layers size={15} style={{ color: 'var(--primary)' }} />
              <strong>{m.title}</strong>
            </div>
            <code style={{ display: 'block', padding: '0.45rem 0.6rem', whiteSpace: 'normal' }}>
              {m.formulaHint}
            </code>
            <p className="small-text muted-text">{m.desc}</p>
            <div className="toolbar-group" style={{ marginTop: 'auto', paddingTop: '0.35rem' }}>
              <span className="pill">
                <Sparkles size={12} style={{ verticalAlign: 'middle' }} /> Sẵn sàng tích hợp GĐ 2
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
