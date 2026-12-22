import { useRouter } from "next/router";
import { useEffect } from "react";
import { AdminLayout, adminPage } from "../../components/admin/AdminLayout";
import { Loader } from "../../components/ds";

/** Ancienne adresse de la gestion des matchs. */
function OldPronoAdmin() {
  const router = useRouter();

  useEffect(() => {
    void router.replace("/admin/matchs");
  }, [router]);

  return (
    <AdminLayout section='matches' title='Matchs'>
      <Loader>Ouverture des matchs…</Loader>
    </AdminLayout>
  );
}

export default adminPage(OldPronoAdmin);
