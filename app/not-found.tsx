export default function NotFound() {
  return (
    <main className="wrap" style={{maxWidth:680,padding:"12vh 24px",lineHeight:1.65}}>
      <a href="/" aria-label="GITZ.my home">
        <img src="/brands/gitz.webp" alt="GITZ.my" width="124" />
      </a>
      <p style={{marginTop:40}}>404 · Page unavailable</p>
      <h1>We couldn't find this page</h1>
      <p style={{marginBlock:16}}>The link may have changed. Search the catalogue by model or send us the product name for a quote.</p>
      <nav aria-label="Continue shopping" style={{display:"flex",flexWrap:"wrap",gap:20,textDecoration:"underline"}}>
        <a href="/">GITZ.my home</a>
        <a href="/assistant">Find a product</a>
        <a href="/request-a-quote">Request a quote</a>
      </nav>
    </main>
  );
}
