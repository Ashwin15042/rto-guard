// Sample shipments for demos and for judges testing the app.
// All names, phone numbers and AWBs are made up.

const RAW = [
  // Open NDRs
  { awb: 'DLV1001', orderId: '#GN-2041', customerName: 'Priya R', city: 'Chennai', state: 'Tamil Nadu', pincode: '600042', courier: 'Delhivery', paymentMode: 'COD', orderValue: 799, attempts: 2, daysAgo: 2, language: 'ta', ndrRemark: 'Customer not reachable, phone switched off' },
  { awb: 'XPB2002', orderId: '#GN-2044', customerName: 'Karthik S', city: 'Madurai', state: 'Tamil Nadu', pincode: '625020', courier: 'Xpressbees', paymentMode: 'COD', orderValue: 1299, attempts: 3, daysAgo: 3, language: 'ta', ndrRemark: 'Customer refused to accept the shipment' },
  { awb: 'ECM3003', orderId: '#GN-2047', customerName: 'Anjali Verma', city: 'Lucknow', state: 'Uttar Pradesh', pincode: '226010', courier: 'Ecom Express', paymentMode: 'COD', orderValue: 649, attempts: 1, daysAgo: 1, language: 'hi', ndrRemark: 'Incomplete address, landmark not given' },
  { awb: 'SFX4004', orderId: '#GN-2050', customerName: 'Rahul Kumar', city: 'Patna', state: 'Bihar', pincode: '800001', courier: 'Shadowfax', paymentMode: 'COD', orderValue: 999, attempts: 2, daysAgo: 2, language: 'hi', ndrRemark: 'Cash not available with customer, asked to come later' },
  { awb: 'DLV1005', orderId: '#GN-2053', customerName: 'Meena K', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641012', courier: 'Delhivery', paymentMode: 'Prepaid', orderValue: 549, attempts: 1, daysAgo: 1, language: 'ta', ndrRemark: 'Door locked, customer out of station' },
  { awb: 'BLD5006', orderId: '#GN-2055', customerName: 'Arjun Nair', city: 'Kochi', state: 'Kerala', pincode: '682016', courier: 'Blue Dart', paymentMode: 'Prepaid', orderValue: 1499, attempts: 1, daysAgo: 1, language: 'en', ndrRemark: 'Fake attempt reported by customer, shipment not attempted' },
  { awb: 'XPB2007', orderId: '#GN-2058', customerName: 'Sunita Sharma', city: 'Jaipur', state: 'Rajasthan', pincode: '302017', courier: 'Xpressbees', paymentMode: 'COD', orderValue: 899, attempts: 2, daysAgo: 4, language: 'hi', ndrRemark: 'Customer not answering calls' },
  { awb: 'ECM3008', orderId: '#GN-2060', customerName: 'Divya L', city: 'Hosur', state: 'Tamil Nadu', pincode: '635109', courier: 'Ecom Express', paymentMode: 'COD', orderValue: 699, attempts: 1, daysAgo: 0, language: 'ta', ndrRemark: 'Address not found, wrong pincode' },
  { awb: 'DLV1009', orderId: '#GN-2062', customerName: 'Rohit Patil', city: 'Pune', state: 'Maharashtra', pincode: '411014', courier: 'Delhivery', paymentMode: 'COD', orderValue: 1199, attempts: 2, daysAgo: 2, language: 'en', ndrRemark: 'Customer says did not order, not interested' },
  { awb: 'SFX4010', orderId: '#GN-2065', customerName: 'Fathima B', city: 'Hyderabad', state: 'Telangana', pincode: '500034', courier: 'Shadowfax', paymentMode: 'Prepaid', orderValue: 599, attempts: 1, daysAgo: 1, language: 'en', ndrRemark: 'Customer asked to reschedule delivery to next day' },

  // Already handled with RTO Guard -> delivered (counted as recovered)
  { awb: 'DLV1011', orderId: '#GN-2010', customerName: 'Lakshmi P', city: 'Trichy', state: 'Tamil Nadu', pincode: '620017', courier: 'Delhivery', paymentMode: 'COD', orderValue: 749, attempts: 2, daysAgo: 6, language: 'ta', ndrRemark: 'Customer not reachable', status: 'DELIVERED', handled: true },
  { awb: 'XPB2012', orderId: '#GN-2013', customerName: 'Vikas Gupta', city: 'Kanpur', state: 'Uttar Pradesh', pincode: '208012', courier: 'Xpressbees', paymentMode: 'COD', orderValue: 899, attempts: 1, daysAgo: 7, language: 'hi', ndrRemark: 'Incomplete address', status: 'DELIVERED', handled: true },
  { awb: 'ECM3013', orderId: '#GN-2016', customerName: 'Nisha M', city: 'Salem', state: 'Tamil Nadu', pincode: '636007', courier: 'Ecom Express', paymentMode: 'COD', orderValue: 1099, attempts: 2, daysAgo: 6, language: 'ta', ndrRemark: 'Cash not available', status: 'DELIVERED', handled: true },
  { awb: 'SFX4014', orderId: '#GN-2019', customerName: 'Imran Khan', city: 'Bhopal', state: 'Madhya Pradesh', pincode: '462016', courier: 'Shadowfax', paymentMode: 'Prepaid', orderValue: 649, attempts: 1, daysAgo: 8, language: 'hi', ndrRemark: 'Door locked', status: 'DELIVERED', handled: true },
  { awb: 'BLD5015', orderId: '#GN-2022', customerName: 'Sneha Iyer', city: 'Bengaluru', state: 'Karnataka', pincode: '560076', courier: 'Blue Dart', paymentMode: 'COD', orderValue: 1399, attempts: 2, daysAgo: 9, language: 'en', ndrRemark: 'Customer not answering', status: 'DELIVERED', handled: true },

  // Returned to origin
  { awb: 'XPB2016', orderId: '#GN-2025', customerName: 'Manoj T', city: 'Vellore', state: 'Tamil Nadu', pincode: '632004', courier: 'Xpressbees', paymentMode: 'COD', orderValue: 999, attempts: 3, daysAgo: 10, language: 'ta', ndrRemark: 'Customer refused', status: 'RTO', handled: true },
  { awb: 'ECM3017', orderId: '#GN-2028', customerName: 'Pooja Singh', city: 'Varanasi', state: 'Uttar Pradesh', pincode: '221005', courier: 'Ecom Express', paymentMode: 'COD', orderValue: 799, attempts: 3, daysAgo: 11, language: 'hi', ndrRemark: 'Customer not reachable', status: 'RTO', handled: false },
  { awb: 'DLV1018', orderId: '#GN-2031', customerName: 'Ajay R', city: 'Nagpur', state: 'Maharashtra', pincode: '440010', courier: 'Delhivery', paymentMode: 'COD', orderValue: 1199, attempts: 3, daysAgo: 12, language: 'en', ndrRemark: 'Address not found', status: 'RTO', handled: false },
];

export function makeDemoShipments(now = new Date()) {
  return RAW.map((r) => {
    const ndrDate = new Date(now.getTime() - r.daysAgo * 86400000).toISOString();
    const { daysAgo, handled, ...rest } = r;
    return {
      ...rest,
      phone: '98XXXXXX' + String(10 + (Number(r.awb.slice(-2)) % 90)),
      ndrDate,
      status: r.status || 'NDR',
      actionTaken: handled
        ? { action: 'Approved via RTO Guard (demo history)', approvedAt: ndrDate, approvedBy: null, jiraIssueKey: null, language: r.language }
        : null,
    };
  });
}
