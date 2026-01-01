interface CategoryRule {
	categoryName: string;
	keywords: string[];
}

const CATEGORY_RULES: CategoryRule[] = [
	{
		categoryName: 'LLM',
		keywords: ['GPT', 'Claude', 'LLM', '大規模言語モデル', 'ChatGPT', 'Gemini', 'Llama', '言語モデル']
	},
	{
		categoryName: '機械学習',
		keywords: ['機械学習', 'ディープラーニング', 'ニューラルネット', '深層学習', 'Deep Learning', 'Neural Network', 'ML', 'DL']
	},
	{
		categoryName: 'CV',
		keywords: ['画像認識', 'コンピュータビジョン', '物体検出', 'Stable Diffusion', 'DALL-E', 'Computer Vision', '画像生成']
	},
	{
		categoryName: 'NLP',
		keywords: ['自然言語処理', 'NLP', 'テキスト生成', '感情分析', 'Text Generation', 'Sentiment Analysis']
	}
];

export async function assignCategories(article: {
	title: string;
	description: string | null;
}): Promise<string[]> {
	const text = `${article.title} ${article.description || ''}`.toLowerCase();
	const matchedCategories: string[] = [];

	for (const rule of CATEGORY_RULES) {
		const matched = rule.keywords.some((keyword) => text.includes(keyword.toLowerCase()));
		if (matched) {
			matchedCategories.push(rule.categoryName);
		}
	}

	// マッチしなかった場合は「その他」
	if (matchedCategories.length === 0) {
		matchedCategories.push('その他');
	}

	return matchedCategories;
}
