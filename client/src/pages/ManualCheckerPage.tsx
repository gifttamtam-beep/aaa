import ManualChecker from "@/components/ManualChecker";
import { Helmet } from "react-helmet";

const ManualCheckerPage = () => {
  return (
    <>
      <Helmet>
        <title>Manual Checker - Nawala Checker</title>
        <meta name="description" content="Check multiple domains at once against Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        <ManualChecker />
      </div>
    </>
  );
};

export default ManualCheckerPage;
