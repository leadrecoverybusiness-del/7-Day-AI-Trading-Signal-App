export default function NotFound() {
  return (
    <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#080d14',color:'#e8eef6',fontFamily:'system-ui',padding:24}}>
      <section style={{maxWidth:520,textAlign:'center'}}>
        <p style={{color:'#4dd6c8',letterSpacing:2,fontSize:12}}>FUTURE TRADING F.M</p>
        <h1>Page not found</h1>
        <p style={{color:'#8290a2'}}>This route is not part of the BTCUSDT paper-trading application.</p>
        <a href="/" style={{color:'#4dd6c8'}}>Return to dashboard</a>
      </section>
    </main>
  );
}
