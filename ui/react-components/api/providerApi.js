import axios from 'axios';
import {isAvailableForAppointments} from "../helper";
import {providerParams, providerUrl} from "../config";
import _ from 'lodash';

export const getAllProviders = async () => {
    try {
        const response = await axios.get(`${providerUrl}?${providerParams}`);
        return _.filter(response.data.results, isAvailableForAppointments);
    } catch(error) {
        console.error(error);
        return error.response;
    }
}
