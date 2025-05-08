import TelegramBotConnection from "@/components/TelegramBotConnection";
import { Helmet } from "react-helmet";

const TelegramBotPage = () => {
  return (
    <>
      <Helmet>
        <title>Telegram Bot - Nawala Checker</title>
        <meta name="description" content="Set up Telegram bot integration to receive notifications about domain status changes in Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        <TelegramBotConnection />
      </div>
    </>
  );
};

export default TelegramBotPage;
