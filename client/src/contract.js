// // import web3 from "./web3";
// // import CredHire from "./contracts/CredHire.json";

// // const contractAddress = "0x262f5f5a78E099E7Db7a4c0BEac301709D57e298";

// // const credhire = new web3.eth.Contract(CredHire.abi, contractAddress);

// // export default credhire;

// import Web3 from "web3";
// import CredHire from "./contracts/CredHire.json";

// let web3;
// let credhire;

// if (window.ethereum) {
//   web3 = new Web3(window.ethereum);

//   const contractAddress = "0x262f5f5a78E099E7Db7a4c0BEac301709D57e298";

//   credhire = new web3.eth.Contract(CredHire.abi, contractAddress);
// } else {
//   console.log("MetaMask not found");
// }

// export default credhire;

import web3 from "./web3";
import CredHire from "./contracts/CredHire.json";

const contractAddress = "0xF889e890d6319626046a00E4a0AedA0d6DDE13A3";

const credhire = new web3.eth.Contract(CredHire.abi, contractAddress);

export default credhire;
