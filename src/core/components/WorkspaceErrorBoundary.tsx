import React from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';

interface Props {
  domainLabel: string;
  onEmergencyBackup?: () => void;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class WorkspaceErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'Lỗi hiển thị không xác định.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="card stack-md"
        style={{
          maxWidth: '640px',
          margin: '3rem auto',
          padding: '1.75rem',
          border: '1px solid var(--rose-border)',
        }}
      >
        <div className="toolbar-row" style={{ gap: '0.65rem', justifyContent: 'flex-start' }}>
          <AlertTriangle size={22} style={{ color: 'var(--rose)' }} />
          <div>
            <h3>Phân hệ {this.props.domainLabel} gặp sự cố hiển thị</h3>
            <p className="small-text muted-text">
              Dữ liệu cá nhân của bạn vẫn an toàn trong bộ nhớ trình duyệt &amp; Cloud.
            </p>
          </div>
        </div>

        <pre
          style={{
            padding: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-subtle)',
            border: '1px solid var(--border)',
            fontSize: '0.8rem',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
          }}
        >
          {this.state.errorMessage}
        </pre>

        <div className="toolbar-group">
          <button type="button" className="btn btn-primary" onClick={this.handleReset}>
            <RefreshCw size={15} /> Tải lại phân hệ này
          </button>
          {this.props.onEmergencyBackup && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={this.props.onEmergencyBackup}
            >
              <Download size={15} /> Tải bản sao lưu JSON khẩn cấp
            </button>
          )}
        </div>
      </div>
    );
  }
}
