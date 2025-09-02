
import axios from "axios";

interface TelegramMessage {
  chat_id: string;
  text: string;
  parse_mode?: string;
}

export class TelegramBot {
  private botToken: string;
  private channelId: string;

  constructor(botToken: string, channelId: string) {
    this.botToken = botToken;
    this.channelId = channelId;
  }

  async sendMessage(message: string): Promise<boolean> {
    try {
      console.log(`Sending Telegram message to channel ${this.channelId}`);
      
      const telegramMessage: TelegramMessage = {
        chat_id: this.channelId,
        text: message,
        parse_mode: "HTML"
      };

      const response = await axios.post(
        `https://api.telegram.org/bot${this.botToken}/sendMessage`,
        telegramMessage
      );

      console.log(`Telegram API response status: ${response.status}`);
      
      if (response.status === 200) {
        console.log("Telegram message sent successfully");
        return true;
      } else {
        console.error("Telegram API returned non-200 status:", response.status, response.data);
        return false;
      }
    } catch (error) {
      console.error("Error sending Telegram message:", error);
      if (axios.isAxiosError(error)) {
        console.error("Axios error details:", {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message
        });
      }
      return false;
    }
  }

  async sendBlockedDomainAlert(domain: string, responseTime: number, userChatId?: string): Promise<boolean> {
    const message = `
🚫 <b>Domain Blocked Alert</b>

<b>Domain:</b> ${domain}
<b>Status:</b> Blocked by Nawala
<b>Response Time:</b> ${responseTime}ms
<b>Time:</b> ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}

The domain has been detected as blocked by Indonesia's Internet Positif filtering system.
    `.trim();

    // Send to main channel
    const channelResult = await this.sendMessage(message);
    
    // If user has personal chat ID, send to them too
    if (userChatId) {
      await this.sendMessageToChat(userChatId, message);
    }
    
    return channelResult;
  }

  async sendUnblockedDomainAlert(domain: string, responseTime: number, userChatId?: string): Promise<boolean> {
    const message = `
✅ <b>Domain Unblocked Alert</b>

<b>Domain:</b> ${domain}
<b>Status:</b> Accessible
<b>Response Time:</b> ${responseTime}ms
<b>Time:</b> ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}

The domain is now accessible and no longer blocked by Nawala.
    `.trim();

    // Send to main channel
    const channelResult = await this.sendMessage(message);
    
    // If user has personal chat ID, send to them too
    if (userChatId) {
      await this.sendMessageToChat(userChatId, message);
    }
    
    return channelResult;
  }

  async sendMessageToChat(chatId: string, message: string): Promise<boolean> {
    try {
      const telegramMessage: TelegramMessage = {
        chat_id: chatId,
        text: message,
        parse_mode: "HTML"
      };

      const response = await axios.post(
        `https://api.telegram.org/bot${this.botToken}/sendMessage`,
        telegramMessage
      );

      return response.status === 200;
    } catch (error) {
      console.error(`Error sending Telegram message to chat ${chatId}:`, error);
      return false;
    }
  }

  async sendAutoMonitoringAlert(domain: string, responseTime: number): Promise<boolean> {
    console.log(`Preparing auto monitoring alert for domain: ${domain}`);
    
    const message = `
🚨 <b>Auto Monitoring Alert - Sistem Enigma</b>

<b>Domain:</b> ${domain}
<b>Status:</b> ⚠️ Terdeteksi Domain Nawala
<b>Response Time:</b> ${responseTime}ms
<b>Waktu Deteksi:</b> ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}

🤖 <b>Sistem Enigma</b> mendeteksi adanya domain yang terblokir oleh Internet Positif melalui auto monitoring.

<b>Bot:</b> @trusploit_bot
    `.trim();

    console.log("Auto monitoring alert message prepared:", message);
    
    const result = await this.sendMessage(message);
    console.log(`Auto monitoring alert send result for ${domain}:`, result);
    
    return result;
  }

  async sendDailySummary(stats: {
    totalChecks: number;
    blockedCount: number;
    accessibleCount: number;
    errorCount: number;
  }): Promise<boolean> {
    const message = `
📊 <b>Daily Summary Report</b>

<b>Date:</b> ${new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })}

<b>Statistics:</b>
• Total Checks: ${stats.totalChecks}
• Blocked Domains: ${stats.blockedCount}
• Accessible Domains: ${stats.accessibleCount}
• Errors: ${stats.errorCount}

<b>Bot:</b> @trusploit_bot
    `.trim();

    return this.sendMessage(message);
  }
}

// Create a singleton instance
export const telegramBot = new TelegramBot(
  "7947378323:AAGWFqlSiDlxcY10Ix4RyiTMAIV3-kAO-yU",
  "-1002846337630"
);
