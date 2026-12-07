import Image from "next/image";
import Link from "next/link";
import { categories, contents, products, type Content } from "@/lib/catalog";
import { menuPhotography } from "@/lib/editorial";
import { storeSections } from "@/lib/store-sections";
import { hasDb } from "@/lib/db";
import { ProductCard } from "@/components/product";
import { BannerParallax } from "@/components/banner-parallax";
import "./campaigns.css";
import "./landing.css";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

const defaults: Content[] = [
  ["inicio", "Gold Summer Store", "Mais do que acessórios, um estilo de vida."],
  ["categorias", "Explore por categoria", ""],
  ["borboleta", "Conjunto Borboleta", "Delicadeza e brilho em cada detalhe."],
  [
    "visita",
    "Gold em sua casa",
    "Consulte as regiões atendidas, as taxas de visita e os horários disponíveis.",
  ],
  ["buzios", "Conjunto Búzios", "O charme do mar em uma composição atemporal."],
].map(([id, title, body], position) => ({
  id,
  title,
  body,
  position,
  image_id: null,
  visible: 1,
  on_home: 1,
}));

const scenes = {
  inicio: {
    image: "abertura",
    kicker: "Acessórios femininos",
    action: "Descubra a coleção",
    bridge: {
      title: "Beleza que brilha em cada detalhe.",
      body: "Explore os acessórios da Gold e encontre as peças que combinam com você.",
    },
  },
  borboleta: {
    image: "borboleta",
    kicker: "Editorial de acessórios",
    action: "Explore os conjuntos",
    bridge: {
      title: "Da leveza das asas ao encanto do mar.",
      body: "O próximo editorial encontra nos búzios a inspiração para uma beleza atemporal.",
    },
  },
  buzios: {
    image: "buzios",
    kicker: "Elegância atemporal",
    action: "Descubra os conjuntos",
    bridge: null,
  },
};

function Campaign({
  item,
  destination,
}: {
  item: Content;
  destination: string;
}) {
  const id = item.id as keyof typeof scenes;
  const scene = scenes[id];
  const opening = id === "inicio";
  const Heading = opening ? "h1" : "h2";
  return (
    <>
      <section
        className={"gold-scene gold-scene--" + id}
        aria-labelledby={"titulo-" + id}
      >
        <div className="gold-scene-visual">
          <div className="gold-scene-image">
            {item.image_id ? (
              <img
                src={"/media/" + item.image_id}
                alt=""
                fetchPriority={opening ? "high" : "auto"}
                loading={opening ? "eager" : "lazy"}
              />
            ) : (
              <Image
                src={"/editorial/" + scene.image + ".webp"}
                alt=""
                fill
                sizes="(max-width: 760px) 100vw, 74vw"
                preload={opening}
              />
            )}
          </div>
        </div>
        <div className="gold-scene-copy">
          <p className="gold-kicker">{scene.kicker}</p>
          <Heading id={"titulo-" + id}>
            {opening && item.title === defaults[0].title ? (
              <>
                Gold Summer <br />
                Store
              </>
            ) : (
              item.title
            )}
          </Heading>
          {item.body && <p className="gold-scene-description">{item.body}</p>}
          <Link className="gold-scene-action" href={destination}>
            {scene.action}
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      {scene.bridge && (
        <div className={"gold-bridge gold-bridge--" + id}>
          <span
            className="gold-bridge-petal gold-bridge-petal--left"
            aria-hidden="true"
          />
          <span
            className="gold-bridge-petal gold-bridge-petal--right"
            aria-hidden="true"
          />
          <div className="gold-bridge-copy">
            <span className="gold-bridge-rule" aria-hidden="true" />
            <h2>{scene.bridge.title}</h2>
            <p>{scene.bridge.body}</p>
          </div>
        </div>
      )}
    </>
  );
}

function EditorialImage({ item }: { item: Content }) {
  return (
    item.image_id && (
      <img src={"/media/" + item.image_id} alt={item.title} loading="lazy" />
    )
  );
}

export default async function Home() {
  const [groups, collections, configured, launches, features] =
    await Promise.all([
      categories(),
      categories("collections"),
      contents(),
      products({ launch: true, limit: 12 }),
      products({ featured: true, limit: 12 }),
    ]);
  const sections = hasDb()
    ? configured.filter((s) => s.on_home || s.id === "inicio")
    : defaults;
  const orderedSections = [
    ...sections.filter(({ id }) => Object.hasOwn(scenes, id)),
    ...sections.filter(
      ({ id }) => id !== "categorias" && !Object.hasOwn(scenes, id),
    ),
    ...sections.filter(({ id }) => id === "categorias"),
  ];
  const menu = menuPhotography.flatMap((photo) => {
    const category = groups.find(({ id }) => id === photo.id);
    return category ? [{ ...category, image: photo.image }] : [];
  });
  const extraGroups = groups.filter(
    ({ id }) =>
      !menu.some((item) => item.id === id) &&
      !storeSections.some((section) => section.id === id),
  );
  const sets = groups.some(({ id }) => id === "conjuntos")
    ? "/catalogo?categoria=conjuntos"
    : "/catalogo";
  return (
    <div className="gold-home">
      <BannerParallax />
      {!sections.some(({ id }) => id === "inicio") && (
        <h1 className="sr-only">Gold Summer Store</h1>
      )}
      {orderedSections.map((item) => {
        const { id, title, body } = item;
        if (Object.hasOwn(scenes, id))
          return (
            <Campaign
              key={id}
              item={item}
              destination={id === "inicio" ? "/catalogo" : sets}
            />
          );
        if (id === "categorias" && groups.length)
          return (
            <section
              className="gold-categories"
              id="categorias"
              aria-labelledby="categorias-titulo"
              key={id}
            >
              <header className="gold-category-heading">
                <h2 id="categorias-titulo">{title}</h2>
                <Link href="/catalogo">
                  Ver catálogo <span aria-hidden="true">↗</span>
                </Link>
              </header>
              {body && <p>{body}</p>}
              <EditorialImage item={item} />
              <ul className="gold-category-list">
                {menu.map(({ id, name, image }) => (
                  <li key={id}>
                    <Link href={"/catalogo?categoria=" + id}>
                      <Image
                        src={"/editorial/" + image + ".webp"}
                        alt=""
                        width={144}
                        height={108}
                      />
                      <span>{name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {extraGroups.length > 0 && (
                <div className="gold-more-categories">
                  {extraGroups.map(({ id, name }) => (
                    <Link key={id} href={"/catalogo?categoria=" + id}>
                      {name}
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        if (id === "colecoes")
          return (
            collections.length > 0 && (
              <section className="section" key={id}>
                <h2 id="colecoes">{title}</h2>
                {body && <p>{body}</p>}
                <EditorialImage item={item} />
                <div className="gold-collection-links">
                  {collections.map(({ id, name }) => (
                    <Link
                      key={id}
                      className="button outline"
                      href={"/catalogo?colecao=" + id}
                    >
                      {name}
                    </Link>
                  ))}
                </div>
              </section>
            )
          );
        if (id === "lancamentos" || id === "destaques") {
          const list = id === "lancamentos" ? launches : features;
          return (
            list.length > 0 && (
              <section className="section" key={id}>
                <h2>{title}</h2>
                {body && <p>{body}</p>}
                <EditorialImage item={item} />
                <div className="grid">
                  {list.map((product) => (
                    <ProductCard product={product} key={product.id} />
                  ))}
                </div>
              </section>
            )
          );
        }
        if (id === "visita")
          return (
            <section
              className="gold-services"
              aria-label="Atendimento e informações"
              key={id}
            >
              <Link href="/gold-em-sua-casa">
                <strong>{title}</strong>
                <span>{body}</span>
              </Link>
              <Link href="/garantia">
                <strong>Garantia legal</strong>
                <span>Direitos do consumidor</span>
              </Link>
              <Link href="/contato">
                <strong>Atendimento</strong>
                <span>Fale com a Gold pelo Instagram</span>
              </Link>
              <EditorialImage item={item} />
            </section>
          );
        return (
          id !== "canais" &&
          (body || item.image_id) && (
            <section className="section editorial" key={id}>
              <EditorialImage item={item} />
              <div>
                <h2>{title}</h2>
                <p>{body}</p>
              </div>
            </section>
          )
        );
      })}
    </div>
  );
}
