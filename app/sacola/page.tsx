import { redirect } from "next/navigation";

export default function BagPage() {
  redirect("/catalogo?sacola=1");
}
