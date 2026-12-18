import React from 'react';

type Props = { children: React.ReactNode; label: string; reset?: string; fatal?: boolean; onDismiss?: () => void };

export class Recovery extends React.Component<Props, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.reset !== this.props.reset) this.setState({ failed: false });
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" data-recovery="" style={{ padding: 16, lineHeight: 1.5 }}>
        Не удалось показать {this.props.label}.{' '}
        <button
          type="button"
          style={{ minHeight: 44 }}
          onClick={() => (this.props.fatal ? location.reload() : this.setState({ failed: false }))}
        >
          {this.props.fatal ? 'Обновить страницу' : 'Повторить'}
        </button>
        {this.props.onDismiss && (
          <button type="button" style={{ minHeight: 44, marginInlineStart: 8 }} onClick={this.props.onDismiss}>
            Закрыть
          </button>
        )}
      </div>
    );
  }
}
