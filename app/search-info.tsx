import {useEffect} from "react";
import {cats, catUrl, parseSpecs, productUrl, type Product} from "@/lib/catalog";
import {meta, origin, pages, summary} from "@/lib/search";

export default function SearchInfo({route,p,category,page,items}:{
  route:string; p?:Product; category:number; page:number; items:Product[];
}) {
  const path = route.startsWith("/?") ? "/" : route.split("?page=")[0] === route ? route.split("?")[0] : route;
  const data = meta(path,p,category,page);
  const url = data.alternates.canonical;
  const photo = data.openGraph.images[0];
  const dealer = path === "/dealer";
  // The storefront uses history.pushState, so Next does not rerun generateMetadata.
  useEffect(()=>{
    const update = (selector:string, value:string, attr="content") =>
      document.querySelectorAll(selector).forEach(node=>node.setAttribute(attr,value));
    update('meta[name="robots"]', dealer ? "noindex, nofollow" : "index, follow, max-image-preview:large");
    if (dealer) {
      document.title = "Dealer login, registration & price list | GITZ.my Malaysia";
      return;
    }
    document.title = data.title;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel","canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href",url);
    update('meta[name="description"]',data.description);
    update('meta[property="og:url"]',url);
    for (const [key,value] of Object.entries({title:data.title,description:data.description,image:photo})) {
      update('meta[property="og:'+key+'"],meta[name="twitter:'+key+'"]',value);
    }
  },[dealer,url,data.title,data.description,photo,route]);

  if (dealer || path !== route) return null;
  const shop = origin+"/#store";
  const site = origin+"/#website";
  const graph: object[] = [
    {"@type":"OnlineStore","@id":shop,name:"GITZ.my",url:origin+"/",logo:origin+"/brands/gitz.webp",
      telephone:"+60133928274",areaServed:{"@type":"Country",name:"Malaysia"}},
    {"@type":"WebSite","@id":site,name:"GITZ.my",url:origin+"/",publisher:{"@id":shop}},
  ];
  const index = p?.cat ?? category;
  const crumbs = [["Home","/"]];
  if (index>=0) crumbs.push([cats[index][0],catUrl(index)]);
  if (p) crumbs.push([p.name,path]);
  else if (page>1) crumbs.push(["Page "+page,path]);
  else if (path!=="/" && category<0) crumbs.push([pages[path]?.[0].split(" | ")[0] || data.title,path]);
  if (crumbs.length>1) graph.push({"@type":"BreadcrumbList","@id":url+"#breadcrumbs",
    itemListElement:crumbs.map(([name,link],i)=>({"@type":"ListItem",position:i+1,name,item:origin+link}))});
  const collection = category>=0 || path==="/brand/duvix";
  graph.push({"@type":collection?"CollectionPage":"WebPage","@id":url+"#page",url,name:data.title,
    description:data.description,isPartOf:{"@id":site},inLanguage:"en-MY",
    breadcrumb:crumbs.length>1?{"@id":url+"#breadcrumbs"}:undefined,
    mainEntity:p?{"@id":url+"#product"}:collection?{"@type":"ItemList",
      itemListElement:items.map((v,i)=>({"@type":"ListItem",position:i+1,name:v.name,url:origin+productUrl(v)}))}:undefined});
  // Checkout is a test flow. Guide prices and sample inventory are not offers.
  if(p) graph.push({"@type":"Product","@id":url+"#product",url,name:p.name,sku:p.id,
    category:cats[p.cat][0],brand:p.brand?{"@type":"Brand",name:p.brand}:undefined,
    description:summary(p),image:photo===origin+"/brands/gitz.webp"?undefined:photo,
    additionalProperty:parseSpecs(p).filter(([k,v])=>k&&v).map(([name,value])=>({"@type":"PropertyValue",name,value}))});
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html:JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c")
  }}/>;
}
