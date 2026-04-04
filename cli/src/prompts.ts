import prompts from 'prompts';
import { validatePort } from './utils.js';

export type ScaffoldAnswers = {
  port: number;
  componentName: string;
  useTailwind: boolean;
};

const COMPONENT_NAME_PATTERN = /^[A-Z][A-Za-z0-9]*$/;

/**
 * 対話式プロンプトを実行し、scaffold に必要な回答を取得する
 */
export async function askQuestions(): Promise<ScaffoldAnswers | null> {
  const answers = await prompts(
    [
      {
        type: 'number',
        name: 'port',
        message: 'ポート番号',
        initial: 3001,
        validate: validatePort,
      },
      {
        type: 'text',
        name: 'componentName',
        message: '初期 exposes コンポーネント名',
        initial: 'Sample',
        validate: (value: string) => {
          if (!value) return 'コンポーネント名を指定してください';
          if (!COMPONENT_NAME_PATTERN.test(value)) {
            return 'コンポーネント名は大文字始まりの英数字で指定してください（例: Checkout）';
          }
          return true;
        },
      },
      {
        type: 'confirm',
        name: 'useTailwind',
        message: 'Tailwind CSS を使用しますか？',
        initial: true,
      },
    ],
    {
      onCancel: () => {
        // Ctrl+C でキャンセルされた場合
        return false;
      },
    },
  );

  // prompts がキャンセルされた場合、不完全なオブジェクトが返される
  if (
    answers.port === undefined ||
    answers.componentName === undefined ||
    answers.useTailwind === undefined
  ) {
    return null;
  }

  return answers as ScaffoldAnswers;
}
