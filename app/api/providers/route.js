import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const providers = [
  { name:'Groq', key:'GROQ_API_KEY', adapter:true },
  { name:'Google Gemini', key:'GEMINI_API_KEY', adapter:true },
  { name:'OpenRouter', key:'OPENROUTER_API_KEY', adapter:true },
  { name:'OpenAI', key:'OPENAI_API_KEY', adapter:true },
  { name:'Anthropic', key:'ANTHROPIC_API_KEY', adapter:true },
  { name:'DeepSeek', key:'DEEPSEEK_API_KEY', adapter:true },
  { name:'Mistral', key:'MISTRAL_API_KEY', adapter:true },
  { name:'Together AI', key:'TOGETHER_API_KEY', adapter:true },
  { name:'Fireworks', key:'FIREWORKS_API_KEY', adapter:true },
  { name:'Cerebras', key:'CEREBRAS_API_KEY', adapter:true },
  { name:'Perplexity', key:'PERPLEXITY_API_KEY', adapter:true },
  { name:'Cohere', key:'COHERE_API_KEY', adapter:true },
  { name:'AI21', key:'AI21_API_KEY', adapter:true },
  { name:'xAI', key:'XAI_API_KEY', adapter:true },
  { name:'Azure OpenAI', key:'AZURE_OPENAI_API_KEY', adapter:true },
  { name:'AWS Bedrock', key:'AWS_ACCESS_KEY_ID', adapter:false },
  { name:'Hugging Face', key:'HUGGINGFACEHUB_API_TOKEN', adapter:true },
  { name:'Ollama', key:'OLLAMA_BASE_URL', adapter:true },
  { name:'LM Studio', key:'LM_STUDIO_BASE_URL', adapter:true },
  { name:'Custom OpenAI-compatible', key:'CUSTOM_OPENAI_BASE_URL', adapter:true }
];
function configured(p) {
  const e = process.env;
  if (!p.adapter) return false;
  if (p.name === 'Azure OpenAI') return Boolean(e.AZURE_OPENAI_API_KEY && e.AZURE_OPENAI_ENDPOINT && e.AZURE_OPENAI_DEPLOYMENT);
  if (p.name === 'Ollama') return Boolean(e.OLLAMA_BASE_URL && e.OLLAMA_MODEL);
  if (p.name === 'LM Studio') return Boolean(e.LM_STUDIO_BASE_URL && e.LM_STUDIO_MODEL);
  if (p.name === 'Custom OpenAI-compatible') return Boolean(e.CUSTOM_OPENAI_BASE_URL && e.CUSTOM_OPENAI_MODEL);
  if (p.name === 'Custom OpenAI-compatible') return Boolean(e.CUSTOM_OPENAI_BASE_URL && e.CUSTOM_OPENAI_MODEL);
  if (p.name === 'Custom OpenAI-compatible') return Boolean(e.CUSTOM_OPENAI_BASE_URL && e.CUSTOM_OPENAI_MODEL);
  if (p.name === 'Hugging Face') return Boolean(e.HUGGINGFACEHUB_API_TOKEN && e.HUGGINGFACE_MODEL);
  return Boolean(e[p.key]);
}
export async function GET() {
  const items = providers.map(p => ({
    name:p.name, configured:configured(p), adapterAvailable:p.adapter,
    configuration:configured(p) ? 'SERVER_ENVIRONMENT_CONFIGURED' : 'NOT_CONFIGURED'
  }));
  return NextResponse.json({
    providers:items, configuredCount:items.filter(p=>p.configured).length,
    totalSlots:items.length, supportedAdapters:items.filter(p=>p.adapterAvailable).length,
    liveCallsEnabled:false,
    note:'Configuration presence only. Secret values and model credentials are never returned. Provider calls require a server access token and per-analysis consent.'
  }, { headers:{'Cache-Control':'no-store'} });
}
