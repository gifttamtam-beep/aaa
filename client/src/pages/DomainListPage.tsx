import DomainList from "@/components/DomainList";
import { Helmet } from "react-helmet";

const DomainListPage = () => {
  return (
    <>
      <Helmet>
        <title>Domain List - Nawala Checker</title>
        <meta name="description" content="Manage your domains and monitor their status against Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        <DomainList />
      </div>
    </>
  );
};

export default DomainListPage;
