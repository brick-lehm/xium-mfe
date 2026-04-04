import Sample from './exposes/Sample';

/**
 * 開発用プレビューアプリ
 * pnpm dev で単体起動し、exposes コンポーネントの動作確認に使用する。
 * 本番環境では使用されない（ホストアプリが exposes を直接ロードする）。
 */
function App() {
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">
        [Dev Preview] sample remote
      </h1>
      <Sample />
    </div>
  );
}

export default App;
