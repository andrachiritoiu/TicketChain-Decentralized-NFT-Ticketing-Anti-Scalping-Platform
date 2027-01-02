pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IEventManager} from "./interfaces/IEventManager.sol";

contract EventManager is AccessControl, IEventManager{
    bytes32 public constant ORGANIZER_ROLE = keccak256("ORGANIZER_ROLE");

    // starile unui eveniment
    enum EventStatus {
        Scheduled, //primita by default
        Cancelled,
        Completed
    }

    // structura unui eveniment 
    struct EventData {
        address organizer;
        uint256 startTime;
        uint256 endTime;
        uint256 resaleMarkupBps;
        uint256 escrowBalance;
        string metadataURI;
        EventStatus status;
    }

    // categorie de bilete 
    struct TicketCategory {
        uint256 price;
        uint256 capacity;
        uint256 sold;
    }

    // events[id] -> eveniment
    mapping(uint256 => EventData) private events;

    // event[id] -> categorii[]
    mapping(uint256 => mapping(uint256 => TicketCategory)) private categories;

    // event[id] -> adresa wallet ului valitatorului [autorizat/nu]
    mapping(uint256 => mapping(address => bool)) private authorizedValidators;

    // cate categorii are fiecare event
    mapping(uint256 => uint256) private categoryCount;

    uint256 private eventCount;

    //erori custom
    error InvalidStartTime();
    error InvalidEndTime();
    error EventNotFound(uint256 eventId);
    error NotEventOrganizer();
    error InvalidValidatorAddress();
    error InvalidCapacity();
    error EventNotScheduled();
    error EventAlreadyStarted();
    error CategoryNotFound(uint256 eventId, uint256 categoryId);

    event EventCreated(uint256 indexed eventId, address indexed organizer, uint256 startTime, uint256 endTime);
    event ValidatorUpdated(uint256 eventId,address validator,bool authorized);
    event TicketCategoryAdded(uint256 indexed eventId, uint256 indexed categoryId, uint256 price, uint256 capacity );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    function createEvent(uint256 startTime, uint256 endTime, uint256 resaleMarkupBps, string calldata metadataURI)
        external onlyRole(ORGANIZER_ROLE) returns (uint256 eventId) {
        if (startTime <= block.timestamp) revert InvalidStartTime();
        if (endTime <= startTime) revert InvalidEndTime();

        eventId=++eventCount;
        events[eventId]=EventData({
            organizer: msg.sender,
            startTime: startTime,
            endTime: endTime,
            resaleMarkupBps: resaleMarkupBps,
            escrowBalance: 0,
            metadataURI: metadataURI,
            status: EventStatus.Scheduled});
        emit EventCreated(eventId, msg.sender, startTime, endTime);
    }

    // pt citirea info despre un event 
    function getEvent(uint256 eventId) external view returns (EventData memory) {
        if (eventId==0 || eventId>eventCount) revert EventNotFound(eventId);
        return events[eventId];
    }

    function getEventCount() external view returns (uint256) {
        return eventCount;
    }

    function isEventActive(uint256 eventId) external view override returns (bool){
    
        if (eventId == 0 || eventId > eventCount) revert EventNotFound(eventId);
        EventData storage eventData = events[eventId];
        
        if (EventStatus.Scheduled == eventData.status && eventData.startTime <= block.timestamp && eventData.endTime > block.timestamp )
            return true;
    
    return false;
    }

    function isResaleAllowed(uint256 eventId) external view override returns (bool){
        if (eventId == 0 || eventId > eventCount) revert EventNotFound(eventId);
        EventData storage eventData = events[eventId];

        if (EventStatus.Scheduled == eventData.status && eventData.startTime > block.timestamp )
            return true;
        return false;
    }

    function isAuthorizedValidator(uint256 eventId, address validator) external view override returns (bool) {
        if (eventId == 0 || eventId > eventCount) revert EventNotFound(eventId);
        return authorizedValidators[eventId][validator];
    }

    function setValidator(uint256 eventId,address validator,bool authorized) external onlyRole(ORGANIZER_ROLE) {
        if (eventId == 0 || eventId > eventCount) revert EventNotFound(eventId);
        EventData storage eventData = events[eventId];
        if (msg.sender != eventData.organizer) revert NotEventOrganizer();
        if ( validator == address(0)) revert InvalidValidatorAddress();

        authorizedValidators[eventId][validator] = authorized;
        emit ValidatorUpdated(eventId, validator, authorized);
    }

    function addTicketCategory(uint256 eventId,uint256 price,uint256 capacity) external onlyRole(ORGANIZER_ROLE) returns (uint256 categoryId) {
    
    //verif dc eventul exista
    if (eventId==0 || eventId>eventCount) revert EventNotFound(eventId);

    EventData storage eventData = events[eventId];

    //verificam daca apelantul este organizatorul evenimentului
    if (msg.sender != eventData.organizer) revert NotEventOrganizer();

    //verificam daca evenimentul este programat
    if (eventData.status != EventStatus.Scheduled) revert EventNotScheduled();

    // verificam daca evenimentul nu a inceput
    if (eventData.startTime <= block.timestamp) revert EventAlreadyStarted();

    // verificam capacitatea
    if (capacity == 0 ) revert InvalidCapacity();

    // incrementam contorul categoriilor
    categoryCount[eventId]+=1;
    categoryId =  categoryCount[eventId];

    // salvam categoria
    categories[eventId][categoryId] = TicketCategory(price,capacity, 0);

    // emitem notificarea
    emit TicketCategoryAdded(eventId,  categoryId, price, capacity );
    }

    function getCategory(uint256 eventId, uint256 categoryId) external view returns (TicketCategory memory){
        // verificam daca evenimentul exista
        if (eventId == 0 || eventId > eventCount) revert EventNotFound(eventId);

        // verificam daca categoria exista
        if (categoryId == 0 || categoryId > categoryCount[eventId]) revert CategoryNotFound(eventId, categoryId);

        return categories[eventId][categoryId];
    }

    function getCategoryCount(uint256 eventId) external view returns (uint256) {
        // verificam daca evenimentul exista
        if (eventId == 0 || eventId > eventCount) revert EventNotFound(eventId);

        // returnam numarul de categorii
        return categoryCount[eventId];
    }
}
