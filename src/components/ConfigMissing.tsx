export function ConfigMissing() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f4f6f8',
        padding: '2rem',
      }}
    >
      <div
        style={{
          maxWidth: 640,
          background: '#fff',
          borderRadius: 12,
          padding: '1.5rem 2rem',
          boxShadow: '0 4px 16px rgba(10,47,107,0.1)',
        }}
      >
        <h1 style={{ color: '#0a2f6b', fontSize: '1.2rem' }}>Configuração do Supabase ausente</h1>
        <p style={{ color: '#1a1a1a', fontSize: '0.9rem' }}>
          As variáveis <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> não foram encontradas
          no build.
        </p>
        <p style={{ color: '#1a1a1a', fontSize: '0.9rem' }}>
          Na Vercel: Project Settings → Environment Variables → adicione as duas variáveis para os ambientes
          Production/Preview/Development e faça um novo deploy (variáveis de ambiente só entram em builds
          criados depois de serem salvas).
        </p>
      </div>
    </div>
  )
}
