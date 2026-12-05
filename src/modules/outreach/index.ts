export { checkRecipient, checkTestAddress, type GuardResult } from "./guard";
export { sendMail, mailMode, type SendResult } from "./mailer";
export {
  saveDraft,
  markTestSent,
  updateOutreach,
  deleteOutreach,
  listOutreach,
  getOutreachForPerson,
  type DraftInput,
  type OutreachListItem,
} from "./tracker";
