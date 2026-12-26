import type { Enquiry } from './useCakeEnquiry'

export function CakeSummary({ enquiry }: { enquiry: Enquiry }) {
  const { message, connected, features } = enquiry
  return <>
    <label>{connected || !features.enquiries ? 'Enquiry summary' : 'Demo message preview'}
      <textarea readOnly rows={Math.min(20,message.split('\n').length+3)} value={message}/>
    </label>
    <small>Final pricing and availability will be confirmed by the baker{features.enquiries ? ' on WhatsApp' : ''}.</small>
  </>
}
