import type { FC } from 'react';

export type SampleProps = {
  title?: string;
};

/**
 * サンプル公開コンポーネント
 * Module Federation 経由でホストアプリから利用される。
 */
const Sample: FC<SampleProps> = ({ title = 'Hello from MFE v2' }) => {
  return (
    <div>
      <h2>{title}</h2>
      <p>このコンポーネントは Module Federation 経由で公開されています。</p>
    </div>
  );
};

export default Sample;
