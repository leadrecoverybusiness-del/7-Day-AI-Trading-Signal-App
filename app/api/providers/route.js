import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const providers = [
  ['Groq','GROQ_API_KEY'],['Google Gemini','GEMINI_API_KEY'],['OpenRouter','OPENROUTER_API_KEY'],
  ['OpenAI','OPENAI_API_KEY'],['Anthropic','ANTHROPIC_API_KEY'],['DeepSeek','DEEPSEEK_API_KEY'],
  ['Mistral','MISTRAL_API_KEY'],['Together AI','TOGETHER_API_KEY'],['Fireworks','FIREWORKS_API_KEY'],
  ['Cerebras','CEREBRAS_API_KEY'],['Perplexity','PERPLEXITY_API_KEY'],['Cohere','COHERE_API_KEY'],
  ['AI21','AI21_API_KEY'],['xAI','XAI_API_KEY'],['Azure OpenAI','AZURE_OPENAI_API_KEY'],
  ['AWS Bedrock','AWS_ACCESS_KEY_ID'],['Hugging Face','HUGGINGFACEHUB_API_TOKEN'],
  ['Ollama','OLLAMA_BASE_URL'],['LM Studio','LM_STUDIO_BASE_URL'],['Custom OpenAI-compatible','CUSTOM_OPENAI_BASE_URL']
];
export async function GET() {
  const items = providers.map(([name, env]) => ({
    name, configured: Boolean(process.env[env]), adapterAvailable: ['Groq','Google Gemini','OpenRouter'].includes(name),
    configuration: process.env[env] ? 'SERVER_ENVIRONMENT_CONFIGURED' : 'NOT_CONFIGURED'
  }));
  return NextResponse.json({
    providers: items, configuredCount: items.filter(p => p.configured).length,
    totalSlots: items.length, liveCallsEnabled: false,
    note: 'Configuration presence only. No provider requests are made and secret values are never returned.'
  }, { headers: { 'Cache-Control': 'no-store' } });
}
